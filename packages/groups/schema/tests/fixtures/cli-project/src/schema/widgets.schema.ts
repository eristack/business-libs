import {
  defineTable,
  defineTableSet,
  id,
  int,
  text,
  timestamp,
} from "../../../../../src/db/index.js";

export const tables = defineTableSet({
  area: "widgets",
  tableNameParam: { default: "demo_widgets" },
  tables: {
    catalog: defineTable({
      name: "demo_widgets",
      columns: {
        id: id().primaryKey(),
        sku: text({ maxLength: 64 }).unique(),
        qty: int().default(0),
        archivedAt: timestamp({ mode: "iso" }).nullable(),
      },
    }),
  },
});