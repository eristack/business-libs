import { defineTable, defineTableSet, text, timestamp } from "@eristack/schema/db";

export const tables = defineTableSet({
  area: "idempotency",
  prefix: { param: "prefix", default: "idempotency" },
  tables: {
    records: defineTable({
      name: "{prefix}_records",
      columns: {
        storageKey: text({ maxLength: 512 }).primaryKey().column("storage_key"),
        state: text({ maxLength: 32 }),
        requestHash: text({ maxLength: 64 }).column("request_hash"),
        responseJson: text().nullable().column("response_json"),
        errorMessage: text().nullable().column("error_message"),
        leaseExpiresAt: timestamp({ mode: "iso" }).nullable().column("lease_expires_at"),
        createdAt: timestamp({ mode: "iso" }).column("created_at"),
        updatedAt: timestamp({ mode: "iso" }).column("updated_at"),
      },
      indexes: [
        { name: "{prefix}_records_key_uq", columns: ["storageKey"], unique: true },
      ],
    }),
  },
});