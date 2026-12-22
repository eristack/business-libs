import { defineTable, defineTableSet, id, int, text, timestamp } from "@eristack/schema/db";

/** App-owned users and document headers. Line QUPS columns stay hand-written. */
export const tables = defineTableSet({
  area: "app",
  prefix: { param: "prefix", default: "app" },
  tables: {
    users: defineTable({
      name: "users",
      columns: {
        id: id().primaryKey(),
        displayName: text({ maxLength: 255 }),
        createdAt: timestamp({ mode: "iso" }),
      },
    }),
    documents: defineTable({
      name: "documents",
      columns: {
        id: id().primaryKey(),
        number: text({ maxLength: 64 }).unique(),
        customerId: text({ maxLength: 255 }),
        currency: text({ maxLength: 16 }),
        status: text({ maxLength: 32 }),
        version: int().default(1),
        idempotencyKey: text({ maxLength: 255 }).unique(),
        attachmentRef: text({ maxLength: 4096 }).nullable(),
      },
    }),
  },
});
