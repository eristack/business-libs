import { decimal, defineTable, defineTableSet, int, text } from "@eristack/schema/db";

export const tables = defineTableSet({
  area: "valuations",
  prefix: { param: "prefix", default: "val" },
  tables: {
    costLayers: defineTable({
      name: "{prefix}_cost_layers",
      columns: {
        keyId: text({ maxLength: 191 }),
        id: text({ maxLength: 64 }).primaryKey(),
        qty: text({ maxLength: 64 }),
        unitCostAmount: decimal(),
        currency: text({ maxLength: 16, varchar: true }),
        receivedAt: text({ maxLength: 40 }),
        expiresAt: text({ maxLength: 40 }).nullable(),
        sort: int(),
      },
    }),
  },
});