---
title: Getting started
description: Post Money amounts to an account chain
---

# Getting started

```bash
pnpm add @eristack/business @eristack/primitives
pnpm add drizzle-orm
```

```ts
import { createFinancialLedger } from "@eristack/business/financial-ledger";
import {
  createDrizzleLedgerStore,
  createHashChainedLedgerTables,
} from "@eristack/business/financial-ledger/drizzle";
import { Money } from "@eristack/primitives/money";

const fin = createFinancialLedger({
  store: createDrizzleLedgerStore({
    db,
    tables: createHashChainedLedgerTables("pgsql"),
  }),
});

await fin.post({
  accountId: "1000",
  currency: "USD",
  openingBalance: "0",
  inAmount: Money.of("100.00", "USD"),
  entryType: "journal",
  entryTypeId: "jv-1",
});

await fin.post({
  accountId: "1000",
  currency: "USD",
  outAmount: "25.50",
  entryType: "journal",
  entryTypeId: "jv-2",
});

await fin.verify("1000", "USD");
```

## Prisma

```ts
import { createPrismaLedgerStore } from "@eristack/business/financial-ledger/prisma";

const fin = createFinancialLedger({ store: createPrismaLedgerStore(prisma) });
```

Sync fragment: `@eristack/business/financial-ledger/prisma/schema.postgresql.prisma --provider postgresql` (hash-chained tables, default `hcl_*`).

`inAmount` / `outAmount` / `adjustment` accept `Money` or decimal strings.
Currency must match the chain.

## Moneyish boundaries

| Layer | Shape |
| --- | --- |
| **Core post input** | `Money` or same-currency decimal **strings** — never JS number literals |
| **Ledger store / chain** | Decimal strings in hash-chained payloads (audit-friendly) |
| **Read / UI** | `hydrateLedgerEntry` / `hydrateLedgerSnapshot` → `Money` for display and totals |

Do not persist `Money` objects in Backseat or Drizzle rows — serialize at the store boundary.

## Read paths (hydrate)

Hashed ledger payloads stay decimal **strings**. For UI and reports, hydrate on read:

```ts
import {
  createFinancialLedger,
  hydrateLedgerEntry,
  hydrateLedgerSnapshot,
} from "@eristack/business/financial-ledger";

const entries = await fin.list("1000", "USD");
const hydrated = entries.map((e) => hydrateLedgerEntry(e, "USD"));
expect(hydrated[0].closingBalance.toJSON().amount).toBe("100");

const snap = await fin.snapshot("1000", "USD");
if (snap) {
  const { balance } = hydrateLedgerSnapshot(snap, "USD");
}
```

Do not change SQL ledger column types — only map strings ↔ `Money` at boundaries.

## Display balances (credit-normal accounts)

Ledger snapshots are debit-positive. Flip liability/equity/income for UI:

```ts
import { trialBalance, signedBalances, displayBalance } from "@eristack/business/financial-ledger";

const raw = await trialBalance(fin, accounts);
const ui = signedBalances(raw, { "1000": "asset", "2000": "liability" });
```

## Trial balance helper

Snapshot many account chains without reimplementing report math:

```ts
import { createFinancialLedger, trialBalance } from "@eristack/business/financial-ledger";

const balances = await trialBalance(fin, [
  { accountId: "1000", currency: "USD" },
  { accountId: "2000", currency: "USD" },
]);
// Map keys: `${accountId}:${currency}` → Money (missing chains omitted)
```

## When **not** to use GL

Document-with-lines ERP (invoices, POs, jobs) usually totals on **QUPS lines** + `@eristack/business/qups` — not a full chart-of-accounts post per line. Use `@eristack/business/financial-ledger` when you need **account balances**, trial balance, or audit chains keyed by `accountId` + currency. See `@eristack/ai-knowledge#document-lines-erp`.

Unit tests may import `createMemoryLedgerStore` from
`@eristack/business/hash-chained-ledger` — never as the deployed default.

## Upgrading ledger entry ids

Financial-ledger posts to the shared hash-chained ledger table. `post({ id })` uses the same opaque text key as `append({ id })`. Postgres migration SQL is in `docs/hash-chained-ledger/adapters.md` § Upgrading ledger entry ids.


