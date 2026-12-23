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
import { createJwtAuth } from "../src/jwt-auth/index.js";
import {
  createCredentialsTable,
  createDrizzleCredentialStore,
  createDrizzleRefreshTokenStore,
  createRefreshTokenTable,
} from "../src/jwt-auth/drizzle/index.js";
import {
  createPrismaCredentialStore,
  createPrismaRefreshTokenStore,
} from "../src/jwt-auth/prisma/index.js";

const PG_URL = process.env.ERISTACK_PRISMA_TEST_PG_URL;
const SLUG = "slug-1";
const JWT_AUTH_PG_FRAGMENT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../prisma/jwt-auth.postgresql.prisma",
);
const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../../..",
);

const PG_DDL = [
  `CREATE TABLE jwt_auth_credentials (
    id uuid PRIMARY KEY,
    subject text NOT NULL UNIQUE,
    username text NOT NULL UNIQUE,
    password_hash text NOT NULL,
    created_at timestamptz NOT NULL,
    updated_at timestamptz NOT NULL,
    disabled_at timestamptz
  )`,
  `CREATE TABLE jwt_auth_refresh_tokens (
    id uuid PRIMARY KEY,
    subject text NOT NULL,
    token_hash text NOT NULL UNIQUE,
    family_id text NOT NULL,
    expires_at timestamptz NOT NULL,
    revoked_at timestamptz,
    created_at timestamptz NOT NULL,
    replaced_by_token_id text,
    claims jsonb
  )`,
];

const SQLITE_DDL = [
  `CREATE TABLE jwt_auth_credentials (
    id TEXT PRIMARY KEY,
    subject TEXT NOT NULL UNIQUE,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    disabled_at INTEGER
  )`,
  `CREATE TABLE jwt_auth_refresh_tokens (
    id TEXT PRIMARY KEY,
    subject TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    family_id TEXT NOT NULL,
    expires_at INTEGER NOT NULL,
    revoked_at INTEGER,
    created_at INTEGER NOT NULL,
    replaced_by_token_id TEXT,
    claims TEXT
  )`,
];

function scratchSchema(tag: string): string {
  return `eristack_idaudit_access_${tag}_${Date.now().toString(36)}_${Math.random()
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
  const db = drizzle(pool);
  return {
    db,
    schema,
    close: async () => {
      await pool.end();
      const drop = new pg.default.Client({ connectionString: PG_URL });
      await drop.connect();
      await drop.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
      await drop.end();
    },
  };
}

async function openPrismaPg(fragment: string, ddl: string[]) {
  const schema = scratchSchema("pr");
  const generatedRoot = path.join(
    REPO_ROOT,
    "tooling/test-harness/node_modules/.cache/eristack-prisma",
  );
  mkdirSync(generatedRoot, { recursive: true });
  const workDir = mkdtempSync(path.join(generatedRoot, "idaudit-access-"));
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
      schema,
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

function credentialRow(id: string, suffix: string) {
  const now = new Date();
  return {
    id,
    subject: `sub_${suffix}`,
    username: `user_${suffix}`,
    passwordHash: "hash",
    createdAt: now,
    updatedAt: now,
    disabledAt: null,
  };
}

function refreshRow(id: string, suffix: string) {
  const now = new Date();
  return {
    id,
    subject: `sub_${suffix}`,
    tokenHash: `hash_${suffix}`,
    familyId: `fam_${suffix}`,
    expiresAt: new Date(now.getTime() + 60_000),
    revokedAt: null,
    createdAt: now,
    replacedByTokenId: null,
  };
}

describe.skipIf(!canUseBetterSqlite())("id contract sqlite jwt-auth", () => {
  let dbHandle: ReturnType<typeof createTestSqliteDb>;

  afterEach(() => {
    dbHandle?.close();
  });

  it("accepts slug ids on SQLite via credential and refresh stores", async () => {
    dbHandle = createTestSqliteDb();
    execSql(dbHandle.sqlite, SQLITE_DDL);
    const credentials = createDrizzleCredentialStore({
      dialect: "sqlite",
      db: dbHandle.db,
      table: createCredentialsTable("sqlite"),
    });
    const refresh = createDrizzleRefreshTokenStore({
      dialect: "sqlite",
      db: dbHandle.db,
      table: createRefreshTokenTable("sqlite"),
    });
    await credentials.save(credentialRow(SLUG, "sqlite_cred"));
    await refresh.save(refreshRow(SLUG, "sqlite_ref"));
    expect((await credentials.findBySubject("sub_sqlite_cred"))?.id).toBe(SLUG);
    expect((await refresh.findById(SLUG))?.id).toBe(SLUG);
  });
});

describe.skipIf(!PG_URL)("id contract postgres jwt-auth", () => {
  let closePg: (() => Promise<void>) | undefined;

  afterEach(async () => {
    await closePg?.();
    closePg = undefined;
  });

  it.fails("accepts slug ids on Postgres", async () => {
    const pg = await openDrizzlePg(PG_DDL);
    closePg = pg.close;
    const store = createDrizzleCredentialStore({
      dialect: "pgsql",
      db: pg.db,
      table: createCredentialsTable("pgsql"),
    });
    await store.save(credentialRow(SLUG, "pg_cred_dz"));
    expect((await store.findBySubject("sub_pg_cred_dz"))?.id).toBe(SLUG);
  });

  it.fails("accepts slug ids on Postgres", async () => {
    const pg = await openDrizzlePg(PG_DDL);
    closePg = pg.close;
    const store = createDrizzleRefreshTokenStore({
      dialect: "pgsql",
      db: pg.db,
      table: createRefreshTokenTable("pgsql"),
    });
    await store.save(refreshRow(SLUG, "pg_ref_dz"));
    expect((await store.findById(SLUG))?.id).toBe(SLUG);
  });

  it("library-generated credential and refresh ids round-trip on Postgres", async () => {
    const pg = await openDrizzlePg(PG_DDL);
    closePg = pg.close;
    const credentials = createDrizzleCredentialStore({
      dialect: "pgsql",
      db: pg.db,
      table: createCredentialsTable("pgsql"),
    });
    const refresh = createDrizzleRefreshTokenStore({
      dialect: "pgsql",
      db: pg.db,
      table: createRefreshTokenTable("pgsql"),
    });
    const auth = createJwtAuth({
      accessSecret: "test-secret-at-least-32-characters-long",
      store: refresh,
      credentials,
    });
    await auth.registerCredentials({
      subject: "user_gen",
      username: "alice_gen",
      password: "password1",
    });
    const cred = await credentials.findBySubject("user_gen");
    expect(cred?.id).toBeTruthy();
    const pair = await auth.issueTokens({ subject: "user_gen" });
    expect((await refresh.findById(pair.sessionId))?.id).toBe(pair.sessionId);
  });

  it.fails("accepts slug ids on Postgres", async () => {
    const pg = await openPrismaPg(JWT_AUTH_PG_FRAGMENT, PG_DDL);
    closePg = pg.close;
    const store = createPrismaCredentialStore(pg.prisma);
    await store.save(credentialRow(SLUG, "pg_cred_pr"));
    expect((await store.findBySubject("sub_pg_cred_pr"))?.id).toBe(SLUG);
  });

  it.fails("accepts slug ids on Postgres", async () => {
    const pg = await openPrismaPg(JWT_AUTH_PG_FRAGMENT, PG_DDL);
    closePg = pg.close;
    const store = createPrismaRefreshTokenStore(pg.prisma);
    await store.save(refreshRow(SLUG, "pg_ref_pr"));
    expect((await store.findById(SLUG))?.id).toBe(SLUG);
  });

  it("library-generated ids round-trip on Postgres via Prisma stores", async () => {
    const pg = await openPrismaPg(JWT_AUTH_PG_FRAGMENT, PG_DDL);
    closePg = pg.close;
    const credentials = createPrismaCredentialStore(pg.prisma);
    const refresh = createPrismaRefreshTokenStore(pg.prisma);
    const id = generateEntityId();
    await credentials.save(credentialRow(id, "pg_cred_uuid"));
    expect((await credentials.findBySubject("sub_pg_cred_uuid"))?.id).toBe(id);
    const rid = generateEntityId();
    await refresh.save(refreshRow(rid, "pg_ref_uuid"));
    expect((await refresh.findById(rid))?.id).toBe(rid);
  });
});
