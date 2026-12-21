export const HOME_WIDGETS_DEFINE_CODE = `import { defineTableSet, defineTable, id, text, int, timestamp } from "@eristack/schema/db";

export const tables = defineTableSet({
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
});`;

/** From \`eristack-schema generate\` (default UUID v7; no idColumn override). */
export const HOME_WIDGETS_DRIZZLE_CODE = `// generated — createPgsqlAppWidgetsTable (excerpt)
id: pgUuid("id").$defaultFn(() => __eristackGenerateUuidV7()).notNull().primaryKey(),
sku: pgText("sku").notNull().unique(),
qty: pgInteger("qty").notNull().default(0),
archivedAt: pgTimestamp("archived_at", {
  withTimezone: true, mode: "string",
}).$type<string | null>(),`;

export const HOME_WIDGETS_PRISMA_CODE = `// generated — postgresql fragment (excerpt)
model EristackWidgetsCatalog {
  id String @id @default(uuid(7)) @db.Uuid
  sku String @unique(map: "app_widgets_sku_unique")
  qty Int @default(0)
  archivedAt DateTime? @map("archived_at") @db.Timestamptz(6)
  @@map("app_widgets")
}`;