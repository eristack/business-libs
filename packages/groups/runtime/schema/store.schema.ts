import { defineTable, defineTableSet, text } from "@eristack/schema/db";

export const tables = defineTableSet({
  area: "backseat",
  prefix: { param: "prefix", default: "backseat" },
  tables: {
    documents: defineTable({
      name: "{prefix}_documents",
      columns: {
        collection: text({ maxLength: 255 }),
        docId: text({ maxLength: 255 }).column("doc_id"),
        payload: text(),
      },
      primaryKey: ["collection", "docId"],
    }),
  },
});