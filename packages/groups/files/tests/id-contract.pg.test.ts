/**
 * Id-contract audit: schema `id()` is uuid on Postgres and text on SQLite.
 * Postgres cases that currently reject slug ids use `it.fails` so a later
 * contract fix turns the suite red. Skip Postgres when ERISTACK_PRISMA_TEST_PG_URL
 * is unset. Scratch schemas are named eristack_idaudit_*.
 */
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  canUseBetterSqlite,
  createTestSqliteDb,
  execSql,
} from "@internal/test-harness";
import { createFileManager, createFileRef } from "../src/file-manager/index.js";
import {
  createDrizzleFileRecordStore,
  createFileManagerTables,
} from "../src/file-manager/drizzle/index.js";
import { createPrismaFileRecordStore } from "../src/file-manager/prisma/index.js";
import { createMemoryStorageDriver } from "../src/file-manager/testing/index.js";

const PG_URL = process.env.ERISTACK_PRISMA_TEST_PG_URL;
const SLUG = "slug-1";
const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(TEST_DIR, "../../../..");
const FRAGMENT = path.join(TEST_DIR, "../prisma/file-manager.postgresql.prisma");

const PG_DDL = [
  `CREATE TABLE file_manager_files (
    id uuid PRIMARY KEY,
    status text NOT NULL,
    namespace text NOT NULL,
    owner_id text,
    client_upload_id text,
    ref_json text NOT NULL,
    created_at timestamptz NOT NULL,
    updated_at timestamptz NOT NULL,
    ready_at timestamptz
  )`,
  `CREATE UNIQUE INDEX file_manager_files_client_upload_uq
     ON file_manager_files (namespace, client_upload_id)`,
];

const SQLITE_DDL = [
  `CREATE TABLE file_manager_files (
    id TEXT PRIMARY KEY,
    status TEXT NOT NULL,
    namespace TEXT NOT NULL,
    owner_id TEXT,
    ref_json TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    ready_at TEXT,
    client_upload_id TEXT
  )`,
  `CREATE UNIQUE INDEX file_manager_files_client_upload_uq
     ON file_manager_files (namespace, client_upload_id)`,
];

function scratchSchema(tag: string): string {
  return `eristack_idaudit_files_${tag}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

function locatePrismaCli(): string {
  const candidates = [
    path.join(REPO_ROOT, "node_modules/.bin/prisma"),
    path.join(REPO_ROOT, "packages/groups/prisma/node_modules/.bin/prisma"),
    path.join(REPO_ROOT, "tooling/test-harness/node_modules/.bin/prisma"),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  throw new Error("prisma CLI not found");
}

function runPrisma(args: string[], cwd: string) {
  const result = spawnSync(locatePrismaCli(), args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (result.status !== 0) {
    throw new Error(
      `prisma ${args.join(" ")} failed (${result.status}): ${result.stderr || result.stdout}`,
    );
  }
}

async function openDrizzlePg(ddl: string[]) {
  const schema = scratchSchema("dz");
  const pg = await import("pg");
  const dropSchema = async () => {
    const drop = new pg.default.Client({ connectionString: PG_URL });
    await drop.connect();
    await drop.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await drop.end();
  };
  try {
    const admin = new pg.default.Client({ connectionString: PG_URL });
    await admin.connect();
    await admin.query(`CREATE SCHEMA "${schema}"`);
    await admin.query(`SET search_path TO "${schema}"`);
    for (const sql of ddl) await admin.query(sql);
    await admin.end();
    const pool = new pg.default.Pool({
      connectionString: PG_URL,
      options: `-c timezone=UTC -c search_path=${schema}`,
    });
    const { drizzle } = await import("drizzle-orm/node-postgres");
    return {
      db: drizzle(pool),
      close: async () => {
        await pool.end();
        await dropSchema();
      },
    };
  } catch (err) {
    await dropSchema();
    throw err;
  }
}

async function openPrismaPg(fragment: string, ddl: string[]) {
  const schema = scratchSchema("pr");
  const generatedRoot = path.join(
    REPO_ROOT,
    "tooling/test-harness/node_modules/.cache/eristack-prisma",
  );
  mkdirSync(generatedRoot, { recursive: true });
  const workDir = mkdtempSync(path.join(generatedRoot, "idaudit-files-"));
  const schemaDir = path.join(workDir, "prisma", "schema");
  mkdirSync(schemaDir, { recursive: true });
  writeFileSync(
    path.join(schemaDir, "base.prisma"),
    `generator client {
  provider = "prisma-client"
  output   = "../generated"
}

datasource db {
  provider = "postgresql"
}
`,
  );
  writeFileSync(
    path.join(schemaDir, path.basename(fragment)),
    readFileSync(fragment, "utf8"),
  );
  const url = new URL(PG_URL!);
  url.searchParams.set("schema", schema);
  writeFileSync(
    path.join(workDir, "prisma.config.ts"),
    `import { defineConfig } from "prisma/config";
export default defineConfig({
  schema: "prisma/schema",
  datasource: { url: ${JSON.stringify(url.toString())} },
});
`,
  );
  runPrisma(["generate", "--config", "prisma.config.ts"], workDir);

  const pg = await import("pg");
  const dropSchema = async () => {
    const drop = new pg.default.Client({ connectionString: PG_URL });
    await drop.connect();
    await drop.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await drop.end();
    rmSync(workDir, { recursive: true, force: true });
  };
  try {
    const admin = new pg.default.Client({ connectionString: PG_URL });
    await admin.connect();
    await admin.query(`CREATE SCHEMA "${schema}"`);
    await admin.query(`SET search_path TO "${schema}"`);
    for (const sql of ddl) await admin.query(sql);
    await admin.end();
    const { PrismaPg } = await import(
      pathToFileURL(
        path.join(
          REPO_ROOT,
          "tooling/test-harness/node_modules/@prisma/adapter-pg/dist/index.mjs",
        ),
      ).href
    );
    const mod = await import(
      pathToFileURL(path.join(workDir, "prisma", "generated", "client.ts")).href
    );
    const prisma = new mod.PrismaClient({
      adapter: new PrismaPg(
        { connectionString: PG_URL, options: "-c timezone=UTC" },
        { schema },
      ),
    });
    return {
      prisma,
      close: async () => {
        await prisma.$disconnect();
        await dropSchema();
      },
    };
  } catch (err) {
    await dropSchema();
    throw err;
  }
}

function fileRecord(id: string) {
  return {
    id,
    status: "pending" as const,
    namespace: "default",
    ref: createFileRef({
      provider: "memory",
      bucket: "memory",
      key: `default/${id}/a.txt`,
      mimeType: "text/plain",
      sizeBytes: 1,
      originalName: "a.txt",
    }),
  };
}

describe.skipIf(!canUseBetterSqlite())("id contract sqlite files", () => {
  let dbHandle: ReturnType<typeof createTestSqliteDb>;
  afterEach(() => dbHandle?.close());

  it("accepts slug ids on SQLite via file store", async () => {
    dbHandle = createTestSqliteDb();
    execSql(dbHandle.sqlite, SQLITE_DDL);
    const store = createDrizzleFileRecordStore({
      db: dbHandle.db,
      tables: createFileManagerTables("sqlite"),
    });
    await store.insert(fileRecord(SLUG));
    expect((await store.getById(SLUG))?.id).toBe(SLUG);
  });
});

describe.skipIf(!PG_URL)("id contract postgres files", () => {
  let closePg: (() => Promise<void>) | undefined;
  afterEach(async () => {
    await closePg?.();
    closePg = undefined;
  });

  it.fails("accepts slug ids on Postgres", async () => {
    const pg = await openDrizzlePg(PG_DDL);
    closePg = pg.close;
    const store = createDrizzleFileRecordStore({
      db: pg.db,
      tables: createFileManagerTables("pgsql"),
    });
    await store.insert(fileRecord(SLUG));
    expect((await store.getById(SLUG))?.id).toBe(SLUG);
  });

  it.fails("accepts slug ids on Postgres", async () => {
    const pg = await openPrismaPg(FRAGMENT, PG_DDL);
    closePg = pg.close;
    const store = createPrismaFileRecordStore(pg.prisma);
    await store.insert(fileRecord(SLUG));
    expect((await store.getById(SLUG))?.id).toBe(SLUG);
  });

  it("library-generated file ids round-trip on Postgres", async () => {
    const pg = await openDrizzlePg(PG_DDL);
    closePg = pg.close;
    const files = createFileManager({
      driver: createMemoryStorageDriver(),
      store: createDrizzleFileRecordStore({
        db: pg.db,
        tables: createFileManagerTables("pgsql"),
      }),
    });
    const session = await files.beginPresignedUpload({
      originalName: "a.txt",
      mimeType: "text/plain",
      sizeBytes: 1,
    });
    expect((await files.getFile(session.fileId))?.id).toBe(session.fileId);
  });
});
