import { decimal, defineTable, defineTableSet, id, int, text } from "@eristack/schema/db";

export const tables = defineTableSet({
  area: "valuations",
  prefix: { param: "prefix", default: "val" },
  tables: {
    costLayers: defineTable({
      name: "{prefix}_cost_layers",
      noPrimaryKey: true,
      prismaIdentifier: ["keyId", "id"],
      columns: {
        keyId: text({ maxLength: 191 }),
        id: id(),
        qty: text({ maxLength: 64 }),
        unitCostAmount: decimal().nullable(),
        currency: text({ maxLength: 16, varchar: true }),
        receivedAt: text({ maxLength: 40 }),
        expiresAt: text({ maxLength: 40 }).nullable(),
        sort: int(),
      },
    }),
  },
});