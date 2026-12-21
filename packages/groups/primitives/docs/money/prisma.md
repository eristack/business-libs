---
title: Prisma adapter
description: "@eristack/primitives/money/prisma — Prisma field lines and row codecs matching Drizzle column names"
sidebar_position: 15
---

# Prisma adapter

`@eristack/primitives/money/prisma` emits **Prisma model field lines** and **row codecs** that mirror `@eristack/primitives/money/drizzle` naming (`@map` equals Drizzle SQL column names). There is no published schema fragment — paste lines into app-owned models.

```bash
pnpm add @eristack/primitives
```

```ts
import {
  moneyFieldLines,
  moneyCurrencyFieldLines,
  toPrismaMoney,
  fromPrismaMoney,
} from "@eristack/primitives/money/prisma";
```

## Field lines

```prisma
model InvoiceLine {
  id String @id
  // paste generated lines (property names = Drizzle TS keys)
  subtotalAmount     String @map("subtotal_amount")
  subtotalCurrency   String @map("subtotal_currency")
  currency           String @map("currency")
}
```

```ts
const paired = moneyFieldLines("subtotal", { mode: "paired" });
const sharedCurrency = moneyCurrencyFieldLines("currency");
const amountOnly = moneyFieldLines("unitPrice", { mode: "amountOnly" });
```

Options: same `naming` / `scope` as Drizzle, plus `nullable`, `default`, `id`, `unique` for Prisma modifiers.

Scalars: amount and currency are always `String` (decimal text + ISO currency code).

## Codecs

Use after `prisma generate` on models that include the lines above:

```ts
await prisma.invoiceLine.create({
  data: {
    id: lineId,
    ...toPrismaMoney("subtotal", subtotalMoney, { mode: "paired" }),
    ...toPrismaCurrencyCode("USD"), // from same subpath
  },
});

const row = await prisma.invoiceLine.findUnique({ where: { id: lineId } });
const subtotal = fromPrismaMoney("subtotal", row!, { mode: "paired" });
```

Amount-only lines need a shared `currency` column or `currency` / `expectCurrency` when unpacking.

## vs Drizzle

| | Drizzle | Prisma |
| --- | --- | --- |
| Schema | `moneyField(dialect, …).columns` | `moneyFieldLines(…)` strings in `.prisma` |
| Write | `pack` on insert values | `toPrismaMoney` |
| Read | `unpack` on row | `fromPrismaMoney` |

Round money with `Rounding.currencyDefault()` before pack, same as Drizzle.

## Migration note

Existing Drizzle migrations already use `*_amount` / `*_currency` column names — Prisma `@map` targets the same physical columns. On Postgres, `@eristack/schema` parity verifies DDL alignment; use one migrator per database.

Overview: [Adapters](./adapters.md) · Drizzle: [drizzle.md](./drizzle.md).