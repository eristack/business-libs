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
import { createPaymentManager } from "../src/payment-manager/index.js";
import {
  createDrizzlePaymentManagerStore,
  createPaymentManagerTables,
} from "../src/payment-manager/drizzle/index.js";
import { createPrismaPaymentManagerStore } from "../src/payment-manager/prisma/index.js";
import { createMemoryPaymentDriver } from "../src/payment-manager/testing/index.js";

const PG_URL = process.env.ERISTACK_PRISMA_TEST_PG_URL;
const SLUG = "slug-1";
const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(TEST_DIR, "../../../..");
const FRAGMENT = path.join(TEST_DIR, "../prisma/payment-manager.postgresql.prisma");

const PG_DDL = [
  `CREATE TABLE payment_manager_payment_intents (
    id uuid PRIMARY KEY,
    status text NOT NULL,
    gateway text NOT NULL,
    idempotency_key text NOT NULL,
    amount_json text NOT NULL,
    gateway_intent_id text,
    client_secret text,
    metadata_json text,
    owner_id text,
    created_at timestamptz NOT NULL,
    updated_at timestamptz NOT NULL
  )`,
  `CREATE UNIQUE INDEX payment_manager_intent_idem_uq ON payment_manager_payment_intents (gateway, idempotency_key)`,
  `CREATE TABLE payment_manager_gateway_events (
    id uuid PRIMARY KEY,
    gateway text NOT NULL,
    event_type text NOT NULL,
    gateway_event_id text,
    payload_json text NOT NULL,
    intent_id text,
    received_at timestamptz NOT NULL
  )`,
  `CREATE UNIQUE INDEX payment_manager_gateway_evt_uq ON payment_manager_gateway_events (gateway, gateway_event_id)`,
];

const SQLITE_DDL = [
  `CREATE TABLE payment_manager_payment_intents (
    id TEXT PRIMARY KEY,
    status TEXT NOT NULL,
    gateway TEXT NOT NULL,
    idempotency_key TEXT NOT NULL,
    amount_json TEXT NOT NULL,
    gateway_intent_id TEXT,
    client_secret TEXT,
    metadata_json TEXT,
    owner_id TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE UNIQUE INDEX payment_manager_intent_idem_uq ON payment_manager_payment_intents (gateway, idempotency_key)`,
  `CREATE TABLE payment_manager_gateway_events (
    id TEXT PRIMARY KEY,
    gateway TEXT NOT NULL,
    event_type TEXT NOT NULL,
    gateway_event_id TEXT,
    payload_json TEXT NOT NULL,
    intent_id TEXT,
    received_at TEXT NOT NULL
  )`,
];

function scratchSchema(tag: string): string {
  return `eristack_idaudit_pay_${tag}_${Date.now().toString(36)}_${Math.random()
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
  const workDir = mkdtempSync(path.join(generatedRoot, "idaudit-pay-"));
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

describe.skipIf(!canUseBetterSqlite())("id contract sqlite payments", () => {
  let dbHandle: ReturnType<typeof createTestSqliteDb>;
  afterEach(() => dbHandle?.close());

  it("accepts slug ids on SQLite via payment store", async () => {
    dbHandle = createTestSqliteDb();
    execSql(dbHandle.sqlite, SQLITE_DDL);
    const store = createDrizzlePaymentManagerStore({
      db: dbHandle.db,
      tables: createPaymentManagerTables("sqlite"),
    });
    await store.insertIntent({
      id: SLUG,
      status: "pending",
      gateway: "memory",
      idempotencyKey: "sqlite-intent",
      amount: { currency: "USD", amount: "1.00" },
    });
    expect((await store.getIntentById(SLUG))?.id).toBe(SLUG);
    await store.appendGatewayEvent({
      id: SLUG,
      gateway: "memory",
      eventType: "succeeded",
      gatewayEventId: "evt-sqlite",
      payloadJson: "{}",
    });
    expect(
      (await store.findGatewayEventByGatewayEventId("memory", "evt-sqlite"))?.id,
    ).toBe(SLUG);
  });
});

describe.skipIf(!PG_URL)("id contract postgres payments", () => {
  let closePg: (() => Promise<void>) | undefined;
  afterEach(async () => {
    await closePg?.();
    closePg = undefined;
  });

  describe("payment_manager_payment_intents", () => {
    it.fails("accepts slug ids on Postgres", async () => {
      const pg = await openDrizzlePg(PG_DDL);
      closePg = pg.close;
      const store = createDrizzlePaymentManagerStore({
        db: pg.db,
        tables: createPaymentManagerTables("pgsql"),
      });
      await store.insertIntent({
        id: SLUG,
        status: "pending",
        gateway: "memory",
        idempotencyKey: "pg-intent-dz",
        amount: { currency: "USD", amount: "1.00" },
      });
      expect((await store.getIntentById(SLUG))?.id).toBe(SLUG);
    });

    it.fails("accepts slug ids on Postgres", async () => {
      const pg = await openPrismaPg(FRAGMENT, PG_DDL);
      closePg = pg.close;
      const store = createPrismaPaymentManagerStore(pg.prisma);
      await store.insertIntent({
        id: SLUG,
        status: "pending",
        gateway: "memory",
        idempotencyKey: "pg-intent-pr",
        amount: { currency: "USD", amount: "1.00" },
      });
      expect((await store.getIntentById(SLUG))?.id).toBe(SLUG);
    });

    it("library-generated intent ids round-trip on Postgres", async () => {
      const pg = await openDrizzlePg(PG_DDL);
      closePg = pg.close;
      const store = createDrizzlePaymentManagerStore({
        db: pg.db,
        tables: createPaymentManagerTables("pgsql"),
      });
      const payments = createPaymentManager({
        store,
        drivers: { memory: createMemoryPaymentDriver("memory") },
      });
      const intent = await payments.createIntent({
        gateway: "memory",
        amount: { currency: "USD", amount: "1.00" },
        idempotencyKey: "pg-intent-gen",
      });
      expect((await store.getIntentById(intent.id))?.id).toBe(intent.id);
    });
  });

  describe("payment_manager_gateway_events", () => {
    it.fails("accepts slug ids on Postgres", async () => {
      const pg = await openDrizzlePg(PG_DDL);
      closePg = pg.close;
      const store = createDrizzlePaymentManagerStore({
        db: pg.db,
        tables: createPaymentManagerTables("pgsql"),
      });
      await store.appendGatewayEvent({
        id: SLUG,
        gateway: "memory",
        eventType: "succeeded",
        gatewayEventId: "evt-pg-dz",
        payloadJson: "{}",
      });
      expect(
        (await store.findGatewayEventByGatewayEventId("memory", "evt-pg-dz"))?.id,
      ).toBe(SLUG);
    });

    it.fails("accepts slug ids on Postgres", async () => {
      const pg = await openPrismaPg(FRAGMENT, PG_DDL);
      closePg = pg.close;
      const store = createPrismaPaymentManagerStore(pg.prisma);
      await store.appendGatewayEvent({
        id: SLUG,
        gateway: "memory",
        eventType: "succeeded",
        gatewayEventId: "evt-pg-pr",
        payloadJson: "{}",
      });
      expect(
        (await store.findGatewayEventByGatewayEventId("memory", "evt-pg-pr"))?.id,
      ).toBe(SLUG);
    });

    it("library-generated gateway event ids round-trip on Postgres", async () => {
      const pg = await openDrizzlePg(PG_DDL);
      closePg = pg.close;
      const store = createDrizzlePaymentManagerStore({
        db: pg.db,
        tables: createPaymentManagerTables("pgsql"),
      });
      const id = generateEntityId();
      await store.appendGatewayEvent({
        id,
        gateway: "memory",
        eventType: "succeeded",
        gatewayEventId: "evt-pg-gen",
        payloadJson: "{}",
      });
      expect(
        (await store.findGatewayEventByGatewayEventId("memory", "evt-pg-gen"))?.id,
      ).toBe(id);
    });
  });
});
