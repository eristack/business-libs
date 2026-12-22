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
import { createCommsHub } from "../src/comms/index.js";
import {
  createCommsTables,
  createDrizzleCommsStore,
} from "../src/comms/drizzle/index.js";
import { createPrismaCommsStore } from "../src/comms/prisma/index.js";
import { createMemoryCommsDriver } from "../src/comms/testing/index.js";

const PG_URL = process.env.ERISTACK_PRISMA_TEST_PG_URL;
const SLUG = "slug-1";
const TEST_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(TEST_DIR, "../../../..");
const FRAGMENT = path.join(TEST_DIR, "../prisma/comms.postgresql.prisma");

const PG_DDL = [
  `CREATE TABLE comms_messages (
    id uuid PRIMARY KEY,
    channel text NOT NULL,
    vendor text NOT NULL,
    idempotency_key text NOT NULL,
    status text NOT NULL,
    "to" text NOT NULL,
    subject text,
    provider_message_id text,
    metadata_json text,
    created_at timestamptz NOT NULL,
    updated_at timestamptz NOT NULL
  )`,
  `CREATE UNIQUE INDEX comms_msg_idem_uq ON comms_messages (vendor, idempotency_key)`,
  `CREATE TABLE comms_delivery_events (
    id uuid PRIMARY KEY,
    vendor text NOT NULL,
    event_type text NOT NULL,
    provider_event_id text,
    message_id text,
    payload_json text NOT NULL,
    received_at timestamptz NOT NULL
  )`,
  `CREATE UNIQUE INDEX comms_delivery_evt_uq ON comms_delivery_events (vendor, provider_event_id)`,
];

const SQLITE_DDL = [
  `CREATE TABLE comms_messages (
    id TEXT PRIMARY KEY,
    channel TEXT NOT NULL,
    vendor TEXT NOT NULL,
    idempotency_key TEXT NOT NULL,
    status TEXT NOT NULL,
    "to" TEXT NOT NULL,
    subject TEXT,
    provider_message_id TEXT,
    metadata_json TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    UNIQUE(vendor, idempotency_key)
  )`,
  `CREATE TABLE comms_delivery_events (
    id TEXT PRIMARY KEY,
    vendor TEXT NOT NULL,
    event_type TEXT NOT NULL,
    provider_event_id TEXT,
    message_id TEXT,
    payload_json TEXT NOT NULL,
    received_at TEXT NOT NULL,
    UNIQUE(vendor, provider_event_id)
  )`,
];

function scratchSchema(tag: string): string {
  return `eristack_idaudit_comms_${tag}_${Date.now().toString(36)}_${Math.random()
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
  const workDir = mkdtempSync(path.join(generatedRoot, "idaudit-comms-"));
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

describe.skipIf(!canUseBetterSqlite())("id contract sqlite comms", () => {
  let dbHandle: ReturnType<typeof createTestSqliteDb>;
  afterEach(() => dbHandle?.close());

  it("accepts slug ids on SQLite via comms store", async () => {
    dbHandle = createTestSqliteDb();
    execSql(dbHandle.sqlite, SQLITE_DDL);
    const store = createDrizzleCommsStore({
      db: dbHandle.db,
      tables: createCommsTables("sqlite"),
    });
    await store.insertMessage({
      id: SLUG,
      channel: "email",
      vendor: "memory",
      idempotencyKey: "sqlite-msg",
      status: "queued",
      to: "a@example.com",
    });
    expect((await store.getMessageById(SLUG))?.id).toBe(SLUG);
    await store.appendDeliveryEvent({
      id: SLUG,
      vendor: "memory",
      eventType: "delivered",
      providerEventId: "evt-sqlite",
      messageId: SLUG,
      payloadJson: "{}",
    });
    expect(
      (await store.findDeliveryEventByProviderEventId("memory", "evt-sqlite"))?.id,
    ).toBe(SLUG);
  });
});

describe.skipIf(!PG_URL)("id contract postgres comms", () => {
  let closePg: (() => Promise<void>) | undefined;
  afterEach(async () => {
    await closePg?.();
    closePg = undefined;
  });

  describe("comms_messages", () => {
    it.fails("accepts slug ids on Postgres", async () => {
      const pg = await openDrizzlePg(PG_DDL);
      closePg = pg.close;
      const store = createDrizzleCommsStore({
        db: pg.db,
        tables: createCommsTables("pgsql"),
      });
      await store.insertMessage({
        id: SLUG,
        channel: "email",
        vendor: "memory",
        idempotencyKey: "pg-msg-dz",
        status: "queued",
        to: "a@example.com",
      });
      expect((await store.getMessageById(SLUG))?.id).toBe(SLUG);
    });

    it.fails("accepts slug ids on Postgres", async () => {
      const pg = await openPrismaPg(FRAGMENT, PG_DDL);
      closePg = pg.close;
      const store = createPrismaCommsStore(pg.prisma);
      await store.insertMessage({
        id: SLUG,
        channel: "email",
        vendor: "memory",
        idempotencyKey: "pg-msg-pr",
        status: "queued",
        to: "a@example.com",
      });
      expect((await store.getMessageById(SLUG))?.id).toBe(SLUG);
    });

    it("library-generated message ids round-trip on Postgres", async () => {
      const pg = await openDrizzlePg(PG_DDL);
      closePg = pg.close;
      const store = createDrizzleCommsStore({
        db: pg.db,
        tables: createCommsTables("pgsql"),
      });
      const hub = createCommsHub({
        store,
        drivers: { memory: createMemoryCommsDriver("memory") },
      });
      const sent = await hub.send({
        channel: "email",
        vendor: "memory",
        idempotencyKey: "pg-msg-gen",
        to: "a@example.com",
        subject: "hi",
        text: "hi",
      });
      expect((await store.getMessageById(sent.id))?.id).toBe(sent.id);
    });
  });

  describe("comms_delivery_events", () => {
    it.fails("accepts slug ids on Postgres", async () => {
      const pg = await openDrizzlePg(PG_DDL);
      closePg = pg.close;
      const store = createDrizzleCommsStore({
        db: pg.db,
        tables: createCommsTables("pgsql"),
      });
      await store.appendDeliveryEvent({
        id: SLUG,
        vendor: "memory",
        eventType: "delivered",
        providerEventId: "evt-pg-dz",
        payloadJson: "{}",
      });
      expect(
        (await store.findDeliveryEventByProviderEventId("memory", "evt-pg-dz"))
          ?.id,
      ).toBe(SLUG);
    });

    it.fails("accepts slug ids on Postgres", async () => {
      const pg = await openPrismaPg(FRAGMENT, PG_DDL);
      closePg = pg.close;
      const store = createPrismaCommsStore(pg.prisma);
      await store.appendDeliveryEvent({
        id: SLUG,
        vendor: "memory",
        eventType: "delivered",
        providerEventId: "evt-pg-pr",
        payloadJson: "{}",
      });
      expect(
        (await store.findDeliveryEventByProviderEventId("memory", "evt-pg-pr"))
          ?.id,
      ).toBe(SLUG);
    });

    it("library-generated delivery event ids round-trip on Postgres", async () => {
      const pg = await openDrizzlePg(PG_DDL);
      closePg = pg.close;
      const store = createDrizzleCommsStore({
        db: pg.db,
        tables: createCommsTables("pgsql"),
      });
      const id = generateEntityId();
      await store.appendDeliveryEvent({
        id,
        vendor: "memory",
        eventType: "delivered",
        providerEventId: "evt-pg-gen",
        payloadJson: "{}",
      });
      expect(
        (await store.findDeliveryEventByProviderEventId("memory", "evt-pg-gen"))
          ?.id,
      ).toBe(id);
    });
  });
});
