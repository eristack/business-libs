import { defineTable, defineTableSet, int, text, timestamp } from "@eristack/schema/db";

export const tables = defineTableSet({
  area: "outbox",
  prefix: { param: "prefix", default: "outbox" },
  tables: {
    messages: defineTable({
      name: "{prefix}_messages",
      columns: {
        id: text({ maxLength: 64 }).primaryKey(),
        aggregateType: text({ maxLength: 128 }).column("aggregate_type"),
        aggregateId: text({ maxLength: 191 }).column("aggregate_id"),
        messageType: text({ maxLength: 128 }).column("message_type"),
        payloadJson: text().column("payload_json"),
        idempotencyKey: text({ maxLength: 255 }).column("idempotency_key"),
        status: text({ maxLength: 32 }),
        attempts: int().default(0),
        lastError: text().nullable().column("last_error"),
        createdAt: timestamp({ mode: "iso" }).column("created_at"),
        updatedAt: timestamp({ mode: "iso" }).column("updated_at"),
      },
      indexes: [{ name: "{prefix}_idem_uq", columns: ["idempotencyKey"], unique: true }],
    }),
  },
});