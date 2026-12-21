import { defineTable, defineTableSet, int, text, timestamp } from "@eristack/schema/db";

export const tables = defineTableSet({
  area: "epoch",
  prefix: { param: "prefix", default: "epoch" },
  tables: {
    counters: defineTable({
      name: "{prefix}_counters",
      columns: {
        scope: text({ maxLength: 255 }).primaryKey(),
        value: int().default(0),
        updatedAt: timestamp({ mode: "iso" }).nullable().column("updated_at"),
      },
    }),
  },
});