/**
 * Typecheck-only: mirrors HOME_WIDGETS_DEFINE_CODE in home-widgets-schema.ts.
 * Not imported by the app — keeps @eristack/schema out of the Next.js bundle.
 */
import { defineTable, defineTableSet, id, int, text, timestamp } from "@eristack/schema/db";

export const homeWidgetsTableSet = defineTableSet({
  area: "widgets",
  tableNameParam: { default: "app_widgets" },
  tables: {
    catalog: defineTable({
      name: "app_widgets",
      columns: {
        id: id().primaryKey(),
        sku: text({ maxLength: 64 }).unique(),
        qty: int().default(0),
        archivedAt: timestamp({ mode: "iso" }).nullable(),
      },
    }),
  },
});