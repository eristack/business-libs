import { defineTable, id, text } from "../../../../../src/db/index.js";

export const tables = defineTable({
  name: "pkg_b_items",
  columns: { id: id().primaryKey(), code: text({ maxLength: 16 }) },
});