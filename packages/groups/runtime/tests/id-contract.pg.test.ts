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
import { generateEntityId } from "@eristack/primitives/entity-id";
import {
  canUseBetterSqlite,
  createTestSqliteDb,
  execSql,
} from "@internal/test-harness";
import { createOutbox } from "../src/outbox/index.js";
import {
  createDrizzleOutboxStore,
  createOutboxTables,
} from "../src/outbox/drizzle/index.js";
import { createPrismaOutboxStore } from "../src/outbox/prisma/index.js";

const PG_URL = process.env.ERISTACK_PRISMA_TEST_PG_URL;
const SLUG = "slug-1";
const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(TEST_DIR, "../../../..");
const FRAGMENT = path.join(TEST_DIR, "../prisma/outbox.postgresql.prisma");

const PG_DDL = [
  `CREATE TABLE outbox_messages (
    id uuid PRIMARY KEY,
    aggregate_type text NOT NULL,
    aggregate_id text NOT NULL,
    message_type text NOT NULL,
    payload_json text NOT NULL,
    idempotency_key text NOT NULL UNIQUE,
    status text NOT NULL,
    attempts integer NOT NULL DEFAULT 0,
    last_error text,
    created_at timestamptz NOT NULL,
    updated_at timestamptz NOT NULL
  )`,
];

const SQLITE_DDL = [
  `CREATE TABLE outbox_messages (
    id TEXT PRIMARY KEY,
    aggregate_type TEXT NOT NULL,
    aggregate_id TEXT NOT NULL,
    message_type TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    idempotency_key TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    last_error TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
];

function scratchSchema(tag: string): string {
  return `eristack_idaudit_outbox_${tag}_${Date.now().toString(36)}_${Math.random()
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
  const workDir = mkdtempSync(path.join(generatedRoot, "idaudit-outbox-"));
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

function enqueueInput(id: string, key: string) {
  return {
    id,
    aggregateType: "invoice",
    aggregateId: "inv-1",
    messageType: "email",
    payloadJson: "{}",
    idempotencyKey: key,
  };
}

describe.skipIf(!canUseBetterSqlite())("id contract sqlite outbox", () => {
  let dbHandle: ReturnType<typeof createTestSqliteDb>;
  afterEach(() => dbHandle?.close());

  it("accepts slug ids on SQLite via outbox enqueue", async () => {
    dbHandle = createTestSqliteDb();
    execSql(dbHandle.sqlite, SQLITE_DDL);
    const outbox = createOutbox(
      createDrizzleOutboxStore({
        db: dbHandle.db,
        tables: createOutboxTables("sqlite"),
      }),
    );
    const row = await outbox.enqueue(enqueueInput(SLUG, "sqlite-outbox"));
    expect(row.id).toBe(SLUG);
  });
});

describe.skipIf(!PG_URL)("id contract postgres outbox", () => {
  let closePg: (() => Promise<void>) | undefined;
  afterEach(async () => {
    await closePg?.();
    closePg = undefined;
  });

  it.fails("accepts slug ids on Postgres", async () => {
    const pg = await openDrizzlePg(PG_DDL);
    closePg = pg.close;
    const outbox = createOutbox(
      createDrizzleOutboxStore({
        db: pg.db,
        tables: createOutboxTables("pgsql"),
      }),
    );
    const row = await outbox.enqueue(enqueueInput(SLUG, "pg-outbox-dz"));
    expect(row.id).toBe(SLUG);
  });

  it.fails("accepts slug ids on Postgres", async () => {
    const pg = await openPrismaPg(FRAGMENT, PG_DDL);
    closePg = pg.close;
    const outbox = createOutbox(createPrismaOutboxStore(pg.prisma));
    const row = await outbox.enqueue(enqueueInput(SLUG, "pg-outbox-pr"));
    expect(row.id).toBe(SLUG);
  });

  it("uuid ids round-trip on Postgres via outbox enqueue", async () => {
    const pg = await openDrizzlePg(PG_DDL);
    closePg = pg.close;
    const store = createDrizzleOutboxStore({
      db: pg.db,
      tables: createOutboxTables("pgsql"),
    });
    const id = generateEntityId();
    const row = await createOutbox(store).enqueue(enqueueInput(id, "pg-outbox-gen"));
    expect(row.id).toBe(id);
    expect((await store.findByIdempotencyKey("pg-outbox-gen"))?.id).toBe(id);
  });
});
