import { defineTable, id, text } from "../../../../../src/db/index.js";

export const tables = defineTable({
  name: "pkg_a_items",
  columns: { id: id().primaryKey(), label: text() },
});