import { defineTable, defineTableSet, text, timestamp } from "@eristack/schema/db";

export const tables = defineTableSet({
  area: "tenancy",
  prefix: { param: "prefix", default: "tenancy" },
  tables: {
    tenants: defineTable({
      name: "{prefix}_tenants",
      columns: {
        key: text({ maxLength: 64 }).primaryKey(),
        name: text(),
        status: text({ maxLength: 32 }),
        createdAt: timestamp({ mode: "iso" }).column("created_at"),
        updatedAt: timestamp({ mode: "iso" }).column("updated_at"),
        metaJson: text().column("meta_json"),
      },
    }),
  },
});
