import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import {
  canUseBetterSqlite,
  canUsePrisma,
  createPrismaSqliteTestClient,
  createTestSqliteDb,
  execSql,
} from "@internal/test-harness";
import { createPaymentManager } from "../../src/payment-manager/index.js";
import {
  createDrizzlePaymentManagerStore,
  createPaymentManagerTables,
} from "../../src/payment-manager/drizzle/index.js";
import { createPrismaPaymentManagerStore } from "../../src/payment-manager/prisma/index.js";
import { generateEntityId } from "@eristack/primitives/entity-id";
import { createMemoryPaymentDriver } from "../../src/payment-manager/testing/index.js";

function rawIsoColumn(
  dbFile: string,
  table: string,
  column: string,
  whereCol: string,
  whereVal: string,
): unknown {
  const h = createTestSqliteDb(dbFile);
  const row = h.sqlite
    .prepare(`SELECT "${column}" FROM "${table}" WHERE "${whereCol}" = ? LIMIT 1`)
    .get(whereVal) as Record<string, unknown> | undefined;
  h.close();
  return row?.[column];
}

const PAYMENT_MANAGER_FRAGMENT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../prisma/payment-manager.sqlite.prisma",
);

const DDL = [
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
  `CREATE UNIQUE INDEX payment_manager_gateway_evt_uq ON payment_manager_gateway_events (gateway, gateway_event_id)`,
];

describe.skipIf(!canUsePrisma())("payment-manager prisma integration", () => {
  let client: Awaited<ReturnType<typeof createPrismaSqliteTestClient>>;

  afterEach(() => {
    client?.cleanup();
  });

  it("persists intent and webhook event", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [PAYMENT_MANAGER_FRAGMENT] });
    const paymentManager = createPaymentManager({
      store: createPrismaPaymentManagerStore(client.prisma),
      drivers: { memory: createMemoryPaymentDriver("memory") },
    });

    const intent = await paymentManager.createIntent({
      gateway: "memory",
      amount: { currency: "USD", amount: "88.50" },
      idempotencyKey: "prisma-int-1",
      ownerId: "cust-1",
    });
    expect(intent.gatewayIntentId).toBeDefined();

    const replay = await paymentManager.createIntent({
      gateway: "memory",
      amount: { currency: "USD", amount: "88.50" },
      idempotencyKey: "prisma-int-1",
    });
    expect(replay.id).toBe(intent.id);

    await paymentManager.handleWebhook({
      gateway: "memory",
      rawBody: JSON.stringify({
        gatewayIntentId: intent.gatewayIntentId,
        status: "succeeded",
      }),
      headers: { get: () => null },
    });

    const loaded = await paymentManager.getIntent(intent.id);
    expect(loaded.status).toBe("succeeded");

    const events = await paymentManager.listGatewayEvents(intent.id);
    expect(events.length).toBe(1);
    expect(events[0]?.intentId).toBe(intent.id);

    const listed = await paymentManager.listIntents({ ownerId: "cust-1" });
    expect(listed).toHaveLength(1);
  });

  it("dedupes parallel gateway event inserts on the same gateway event id", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [PAYMENT_MANAGER_FRAGMENT] });
    const store = createPrismaPaymentManagerStore(client.prisma);
    const paymentManager = createPaymentManager({
      store,
      drivers: { memory: createMemoryPaymentDriver("memory") },
    });
    const intent = await paymentManager.createIntent({
      gateway: "memory",
      amount: { currency: "USD", amount: "10.00" },
      idempotencyKey: "par-webhook",
    });

    const results = await Promise.all(
      Array.from({ length: 6 }, () =>
        store.appendGatewayEvent({
          id: generateEntityId(),
          gateway: "memory",
          eventType: "test",
          gatewayEventId: "gw-evt-dup",
          payloadJson: "{}",
          intentId: intent.id,
        }),
      ),
    );
    expect(new Set(results.map((r) => r.id)).size).toBe(1);
  });

  describe.skipIf(!process.env.ERISTACK_PRISMA_TEST_PG_URL)(
    "drizzle → prisma on postgres",
    () => {
      it("reads intents written by the Drizzle adapter in the same schema", async () => {
        client = await createPrismaSqliteTestClient({ fragments: [PAYMENT_MANAGER_FRAGMENT] });
        const configText = readFileSync(
          path.join(client.dir, "prisma.config.ts"),
          "utf8",
        );
        const urlMatch = configText.match(/url: (\"(?:[^\"\\\\]|\\\\.)*\")/);
        expect(urlMatch).toBeTruthy();
        const pgUrl = JSON.parse(urlMatch![1]!) as string;
        const schemaName = new URL(pgUrl).searchParams.get("schema");
        expect(schemaName).toBeTruthy();

        const pg = await import("pg");
        const pool = new pg.default.Pool({
          connectionString: pgUrl,
          options: "-c timezone=UTC",
        });
        await pool.query(`SET search_path TO "${schemaName}"`);
        const { drizzle } = await import("drizzle-orm/node-postgres");
        const db = drizzle(pool);

        try {
          const tables = createPaymentManagerTables("pgsql");
          const drizzlePm = createPaymentManager({
            store: createDrizzlePaymentManagerStore({ db, tables }),
            drivers: { memory: createMemoryPaymentDriver("memory") },
          });
          const intent = await drizzlePm.createIntent({
            gateway: "memory",
            amount: { currency: "USD", amount: "42.00" },
            idempotencyKey: "pg-cross-orm",
            ownerId: "pg-owner",
          });

          const prismaStore = createPrismaPaymentManagerStore(client.prisma);
          const loaded = await prismaStore.findIntentByIdempotencyKey("memory", "pg-cross-orm");
          expect(loaded?.id).toBe(intent.id);
          expect(loaded?.amount).toEqual({ currency: "USD", amount: "42.00" });
          expect(loaded?.ownerId).toBe("pg-owner");
        } finally {
          await pool.end();
        }
      });
    },
  );

  describe.skipIf(!canUseBetterSqlite())("sqlite cross-ORM parity", () => {
    it("drizzle write → prisma read (port + raw timestamps)", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "pay-d2p-"));
      const dbFile = path.join(dir, "parity.sqlite");
      const drizzleHandle = createTestSqliteDb(dbFile);
      for (const sql of DDL) execSql(drizzleHandle.sqlite, [sql]);

      const tables = createPaymentManagerTables("sqlite");
      const drizzleStore = createDrizzlePaymentManagerStore({ db: drizzleHandle.db, tables });
      const drizzlePm = createPaymentManager({
        store: drizzleStore,
        drivers: { memory: createMemoryPaymentDriver("memory") },
      });
      const intent = await drizzlePm.createIntent({
        gateway: "memory",
        amount: { currency: "IDR", amount: "1000.00" },
        idempotencyKey: "parity-intent",
        ownerId: "owner-parity",
      });
      drizzleHandle.close();

      client = await createPrismaSqliteTestClient({
        fragments: [PAYMENT_MANAGER_FRAGMENT],
        sqlitePath: dbFile,
        applySchema: false,
      });
      const prismaStore = createPrismaPaymentManagerStore(client.prisma);
      const loaded = await prismaStore.findIntentByIdempotencyKey("memory", "parity-intent");
      expect(loaded?.id).toBe(intent.id);
      expect(
        rawIsoColumn(
          dbFile,
          "payment_manager_payment_intents",
          "created_at",
          "id",
          intent.id,
        ),
      ).toBe(loaded!.createdAt);
      expect(
        rawIsoColumn(
          dbFile,
          "payment_manager_payment_intents",
          "updated_at",
          "id",
          intent.id,
        ),
      ).toBe(loaded!.updatedAt);
    });

    it("prisma write → drizzle read", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "pay-p2d-"));
      const dbFile = path.join(dir, "parity.sqlite");
      client = await createPrismaSqliteTestClient({
        fragments: [PAYMENT_MANAGER_FRAGMENT],
        sqlitePath: dbFile,
      });
      const prismaStore = createPrismaPaymentManagerStore(client.prisma);
      const id = generateEntityId();
      await prismaStore.insertIntent({
        id,
        status: "pending",
        gateway: "memory",
        idempotencyKey: "p2d",
        amount: { currency: "USD", amount: "1.00" },
      });

      const drizzleHandle = createTestSqliteDb(dbFile);
      const loaded = await createDrizzlePaymentManagerStore({
        db: drizzleHandle.db,
        tables: createPaymentManagerTables("sqlite"),
      }).findIntentByIdempotencyKey("memory", "p2d");
      expect(loaded?.id).toBe(id);
      drizzleHandle.close();
    });
  });
});