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

  describe.skipIf(!canUseBetterSqlite())("drizzle → prisma table parity", () => {
    it("reads rows written by the Drizzle adapter", async () => {
      const dir = mkdtempSync(path.join(tmpdir(), "outbox-parity-"));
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
      expect(row?.payloadJson).toBe('{"v":1}');
    });
  });
});