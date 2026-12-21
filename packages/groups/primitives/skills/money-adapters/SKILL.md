---
name: money-adapters
description: >
  Persist and wire @eristack/primitives/money: Drizzle SQL columns, REST wire codec, Zod 4
  schemas, Express/Nest HTTP, client revive, React form helpers including
  createAmountOnlyFieldValidators for flat amount strings + shared row currency
  (QUPS lines). Use when storing prices in SQL, validating API bodies, or mapping
  flat DB columns vs MoneyJSON.
metadata:
  type: adapter
  library: '@eristack/primitives/money'
sources:
  - 'eristack/business-libs:packages/groups/primitives/money/docs/wiring-production.md'
---

# @eristack/primitives/money — Adapters

Next file is `docs/wiring-production.md` only. Subpath names below are the exports in that guide, not extra files to open.

| Subpath | Use |
| --- | --- |
| `./drizzle` | SQL columns, pack/unpack, naming |
| `./prisma` | `moneyFieldLines`, `toPrismaMoney` / `fromPrismaMoney` |
| `./rest` | `parseMoneyJSON` / `serializeMoney` |
| `./zod` | Zod **4** only (peer `^4.0.0`) |
| `./express` | `readMoney` / `sendMoney` |
| `./nest` | `ParseMoneyPipe` |
| `./client` | `reviveMoney` after fetch |
| `./react` | TanStack Form string helpers |

## Three representations

| Layer | Shape |
| --- | --- |
| Wire / forms | `{ currency, amount }` strings |
| App SQL | Flat `*_amount` + `currency` |
| Hash-chained ledger | Decimal **text** in hash — never numeric SQL |

## Quick picks

**Postgres line table:** `moneyField` + shared `currency` in wiring-production.

**Prisma models:** paste `moneyFieldLines("subtotal", { mode: "paired" })` into app schema; write/read with `toPrismaMoney` / `fromPrismaMoney` (`packages/groups/primitives/docs/money/prisma.md`).

**API body → Money:** `parseMoneyJSON` or Zod. **Express** wraps the REST helpers. **Browser after fetch:** `reviveMoney`. **Form state:** strings, `Money` on submit.

**QUPS / shared row currency:** `createAmountOnlyFieldValidators({ currency })` + `submitAmountOnlyFormValue` — flat amount strings, not nested MoneyJSON.

## Rules

1. Round before SQL pack (`Rounding.currencyDefault()`).
2. Never JSON-number amounts on the wire.
3. Hash-chained ledger payloads stay decimal text.

## See also

- `money-amounts` · `money-ledger`
- QUPS: `qups-adapters` + `/docs/qups/stores`

