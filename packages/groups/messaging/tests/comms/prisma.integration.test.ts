import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { generateEntityId } from "@eristack/primitives/entity-id";
import {
  canUseBetterSqlite,
  canUsePrisma,
  createPrismaSqliteTestClient,
  createTestSqliteDb,
  execSql,
} from "@internal/test-harness";
import { createCommsTables, createDrizzleCommsStore } from "../../src/comms/drizzle/index.js";
import { createPrismaCommsStore } from "../../src/comms/prisma/index.js";

const COMMS_FRAGMENT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../prisma/comms.sqlite.prisma",
);

const DDL = [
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

describe.skipIf(!canUsePrisma())("comms prisma integration", () => {
  let client: Awaited<ReturnType<typeof createPrismaSqliteTestClient>>;

  afterEach(() => {
    client?.cleanup();
  });

  it("persists messages and delivery events via createPrismaCommsStore", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [COMMS_FRAGMENT] });
    const store = createPrismaCommsStore(client.prisma);

    const messageId = generateEntityId();
    await store.insertMessage({
      id: messageId,
      channel: "email",
      vendor: "sendgrid",
      idempotencyKey: "welcome-user-1",
      status: "sent",
      to: "user@example.com",
      subject: "Welcome",
      providerMessageId: "sg-msg-1",
    });

    const byKey = await store.findMessageByIdempotencyKey("sendgrid", "welcome-user-1");
    expect(byKey?.id).toBe(messageId);
    expect(byKey?.status).toBe("sent");

    const eventId = generateEntityId();
    const event = await store.appendDeliveryEvent({
      id: eventId,
      vendor: "sendgrid",
      eventType: "delivered",
      providerEventId: "evt-1",
      messageId,
      payloadJson: "{}",
    });
    expect(event.id).toBe(eventId);

    const dup = await store.appendDeliveryEvent({
      id: generateEntityId(),
      vendor: "sendgrid",
      eventType: "delivered",
      providerEventId: "evt-1",
      messageId,
      payloadJson: "{}",
    });
    expect(dup.id).toBe(eventId);
  });

  it("dedupes parallel delivery event inserts on the same provider event id", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [COMMS_FRAGMENT] });
    const store = createPrismaCommsStore(client.prisma);
    const messageId = generateEntityId();
    await store.insertMessage({
      id: messageId,
      channel: "email",
      vendor: "sendgrid",
      idempotencyKey: "idem-par",
      status: "sent",
      to: "a@example.com",
    });

    const results = await Promise.all(
      Array.from({ length: 8 }, () =>
        store.appendDeliveryEvent({
          id: generateEntityId(),
          vendor: "sendgrid",
          eventType: "delivered",
          providerEventId: "evt-par",
          messageId,
          payloadJson: "{}",
        }),
      ),
    );
    const ids = new Set(results.map((r) => r.id));
    expect(ids.size).toBe(1);
  });

  describe.skipIf(!process.env.ERISTACK_PRISMA_TEST_PG_URL)(
    "drizzle → prisma on postgres",
    () => {
      it("reads messages written by the Drizzle adapter in the same schema", async () => {
        client = await createPrismaSqliteTestClient({ fragments: [COMMS_FRAGMENT] });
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
          const tables = createCommsTables("pgsql");
          const drizzleStore = createDrizzleCommsStore({ db, tables });
          const messageId = generateEntityId();
          await drizzleStore.insertMessage({
            id: messageId,
            channel: "email",
            vendor: "sendgrid",
            idempotencyKey: "pg-cross-orm",
            status: "sent",
            to: "pg@example.com",
          });

          const prismaStore = createPrismaCommsStore(client.prisma);
          const row = await prismaStore.findMessageByIdempotencyKey("sendgrid", "pg-cross-orm");
          expect(row?.id).toBe(messageId);
        } finally {
          await pool.end();
        }
      });
    },
  );

  describe.skipIf(!canUseBetterSqlite())("drizzle → prisma table parity", () => {
    it("reads rows written by the Drizzle adapter", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "comms-parity-"));
      const dbFile = path.join(dir, "parity.sqlite");
      const drizzleHandle = createTestSqliteDb(dbFile);
      execSql(drizzleHandle.sqlite, DDL);

      const tables = createCommsTables("sqlite");
      const drizzleStore = createDrizzleCommsStore({ db: drizzleHandle.db, tables });
      const messageId = generateEntityId();
      await drizzleStore.insertMessage({
        id: messageId,
        channel: "email",
        vendor: "sendgrid",
        idempotencyKey: "parity-1",
        status: "sent",
        to: "user@example.com",
        providerMessageId: "sg-parity",
      });
      drizzleHandle.close();

      client = await createPrismaSqliteTestClient({
        fragments: [COMMS_FRAGMENT],
        sqlitePath: dbFile,
        applySchema: false,
      });
      const prismaStore = createPrismaCommsStore(client.prisma);
      const byKey = await prismaStore.findMessageByIdempotencyKey("sendgrid", "parity-1");
      expect(byKey?.id).toBe(messageId);
      expect(await prismaStore.findMessageByProviderId("sendgrid", "sg-parity")).toEqual(byKey);
    });
  });
});