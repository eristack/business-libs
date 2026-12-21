import { mkdtempSync } from "node:fs";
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
import { createOutbox } from "../../src/outbox/index.js";
import { createDrizzleOutboxStore, createOutboxTables } from "../../src/outbox/drizzle/index.js";
import { createPrismaOutboxStore } from "../../src/outbox/prisma/index.js";
import { expectRawIsoColumn, readRawRow } from "../helpers/sqlite-cross-orm.js";

const OUTBOX_FRAGMENT = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../prisma/outbox.sqlite.prisma",
);

const DDL = [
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

describe.skipIf(!canUsePrisma())("outbox prisma integration", () => {
  let client: Awaited<ReturnType<typeof createPrismaSqliteTestClient>>;

  afterEach(() => {
    client?.cleanup();
  });

  it("dedupes enqueue by idempotencyKey", async () => {
    client = await createPrismaSqliteTestClient({ fragments: [OUTBOX_FRAGMENT] });
    const store = createPrismaOutboxStore(client.prisma);
    const outbox = createOutbox(store);

    const input = {
      id: generateEntityId(),
      aggregateType: "purchase_order",
      aggregateId: "po-1",
      messageType: "comms.send",
      payloadJson: "{}",
      idempotencyKey: "po-1-email",
    };

    const first = await outbox.enqueue(input);
    const second = await outbox.enqueue({ ...input, id: generateEntityId() });
    expect(second.id).toBe(first.id);
  });

  describe.skipIf(!canUseBetterSqlite())("sqlite cross-ORM parity", () => {
    it("drizzle write → prisma read (port + raw timestamps)", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "outbox-d2p-"));
      const dbFile = path.join(dir, "parity.sqlite");
      const drizzleHandle = createTestSqliteDb(dbFile);
      execSql(drizzleHandle.sqlite, DDL);

      const tables = createOutboxTables("sqlite");
      const drizzleOutbox = createOutbox(
        createDrizzleOutboxStore({ db: drizzleHandle.db, tables }),
      );
      const id = generateEntityId();
      await drizzleOutbox.enqueue({
        id,
        aggregateType: "invoice",
        aggregateId: "inv-1",
        messageType: "email",
        payloadJson: '{"v":1}',
        idempotencyKey: "inv-1-email",
      });
      drizzleHandle.close();

      client = await createPrismaSqliteTestClient({
        fragments: [OUTBOX_FRAGMENT],
        sqlitePath: dbFile,
        applySchema: false,
      });
      const prismaStore = createPrismaOutboxStore(client.prisma);
      const row = await prismaStore.findByIdempotencyKey("inv-1-email");
      expect(row?.id).toBe(id);
      const raw = readRawRow(dbFile, "outbox_messages", ["created_at", "updated_at"], {
        column: "id",
        value: id,
      });
      expectRawIsoColumn(raw?.created_at, row!.createdAt);
      expectRawIsoColumn(raw?.updated_at, row!.updatedAt);
    });

    it("prisma write → drizzle read", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "outbox-p2d-"));
      const dbFile = path.join(dir, "parity.sqlite");
      client = await createPrismaSqliteTestClient({
        fragments: [OUTBOX_FRAGMENT],
        sqlitePath: dbFile,
      });
      const id = generateEntityId();
      const prismaOutbox = createOutbox(createPrismaOutboxStore(client.prisma));
      await prismaOutbox.enqueue({
        id,
        aggregateType: "invoice",
        aggregateId: "inv-2",
        messageType: "email",
        payloadJson: "{}",
        idempotencyKey: "inv-2-email",
      });

      const drizzleHandle = createTestSqliteDb(dbFile);
      const drizzleRow = await createDrizzleOutboxStore({
        db: drizzleHandle.db,
        tables: createOutboxTables("sqlite"),
      }).findByIdempotencyKey("inv-2-email");
      expect(drizzleRow?.id).toBe(id);
      drizzleHandle.close();
    });

    it("claimBatch orders by created_at across mixed writers", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "outbox-order-"));
      const dbFile = path.join(dir, "order.sqlite");
      const drizzleHandle = createTestSqliteDb(dbFile);
      execSql(drizzleHandle.sqlite, DDL);
      const early = "2024-01-01T00:00:00.000Z";
      const idEarly = generateEntityId();
      execSql(drizzleHandle.sqlite, [
        `INSERT INTO outbox_messages (id, aggregate_type, aggregate_id, message_type, payload_json, idempotency_key, status, attempts, created_at, updated_at)
         VALUES ('${idEarly}', 'a', '1', 't', '{}', 'early', 'pending', 0, '${early}', '${early}')`,
      ]);
      drizzleHandle.close();

      client = await createPrismaSqliteTestClient({
        fragments: [OUTBOX_FRAGMENT],
        sqlitePath: dbFile,
        applySchema: false,
      });
      const prismaStore = createPrismaOutboxStore(client.prisma);
      const idLate = generateEntityId();
      const lateRow = await prismaStore.enqueue({
        id: idLate,
        aggregateType: "a",
        aggregateId: "2",
        messageType: "t",
        payloadJson: "{}",
        idempotencyKey: "late",
      });
      expect(lateRow.createdAt > early).toBe(true);

      const batch = await prismaStore.claimBatch(2);
      expect(batch.map((m) => m.id)).toEqual([idEarly, idLate]);
    });
  });
});