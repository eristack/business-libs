---
name: qups-adapters
description: >
  Optional @eristack/business/qups/drizzle: qupsLineColumns injected into app detail
  tables; withQupsColumns from calculateLine for inserts. Profile/line stores
  only if you need a field catalog — everyday form/BE math uses calculateLine.
metadata:
  type: adapter
  library: '@eristack/business/qups'
sources:
  - 'eristack/business-libs:packages/capability/qups/docs/stores.md'
  - 'eristack/business-libs:packages/capability/qups/src/drizzle/line-columns.ts'
---

# @eristack/business/qups — Adapters (optional)

Prefer `calculateLine` / `patchLine` / `withQupsColumns` from the main package.

Injectable columns use **one shared `currency`** plus `@eristack/primitives/money/drizzle`
amount columns (`unitPriceAmount` → SQL `unit_price_amount`, …). No per-field
`currency_*` duplicates.

```ts
import { calculateLine, withQupsColumns } from "@eristack/business/qups";
import { qupsLineColumns } from "@eristack/business/qups/drizzle";

const invoiceLines = pgTable("invoice_lines", {
  id: text("id").primaryKey(),
  itemId: text("item_id").notNull(),
  ...qupsLineColumns("pgsql"),
});

const line = calculateLine({ truth: "quantity+unitPrice", currency: "USD", quantity: "2", unitPrice: "50", round: true });
await db.insert(invoiceLines).values(withQupsColumns({ id, itemId: "SKU-1" }, line));
```

## Prisma

`qupsLineFieldLines()` from `@eristack/business/qups/prisma` for app line models; catalog tables via `createPrismaPricingProfileStore` / `createPrismaPricingLineStore({ prisma: { ...prisma, line: prisma.invoiceLine } })`.

## Upgrading pricing profile ids

`qups_pricing_profiles.id` is an opaque text key. `profile_id` on `qups_pricing_fields` and `qups_pricing_profile_modifier_kinds` is already `text`. Convert a uuid-typed Postgres column in place:

```sql
ALTER TABLE qups_pricing_profiles
  ALTER COLUMN id TYPE text USING id::text;
```

Prisma Postgres fragments now emit `id String @id` with no `@db.Uuid` on profiles. Field and modifier ids stay UUID v7. Full notes: package doc `docs/qups/stores.md` § Upgrading pricing profile ids.


