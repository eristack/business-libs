---
name: financial-ledger-core
description: >
  @eristack/business/financial-ledger: createFinancialLedger post/list/snapshot/verify by
  accountId+currency with @eristack/primitives/money. Default store is Drizzle — memory is
  tests only.
metadata:
  type: core
  library: "@eristack/business/financial-ledger"
sources:
  - "eristack/business-libs:packages/capability/financial-ledger/docs/concepts.md"
  - "eristack/business-libs:packages/capability/financial-ledger/docs/getting-started.md"
---

# Financial ledger core

GL stream key: `fin:{accountId}:{currency}`. Amounts via Money or decimal strings.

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
  openingBalance: Money.of("0", "USD"),
  inAmount: Money.of("100.00", "USD"),
  entryType: "journal",
  entryTypeId: "jv-1",
});
await fin.verify("1000", "USD");
```

Report helpers:

```ts
import {
  trialBalance,
  displayBalance,
  signedBalances,
  buildBalancedPostingPair,
  buildReversalPost,
} from "@eristack/business/financial-ledger";

const raw = await trialBalance(fin, [{ accountId: "1000", currency: "USD" }]);
const ui = signedBalances(raw, { "1000": "asset", "2000": "liability" });
// Or per row: displayBalance(raw.get("2000:USD")!, "liability")
```

**Read path:** ledger stores decimal strings in the hash. Hydrate for UI:

```ts
import { hydrateLedgerEntry } from "@eristack/business/financial-ledger";

const entries = await fin.list("1000", "USD");
entries.map((e) => hydrateLedgerEntry(e, "USD").closingBalance);
```

Do **not** default to `createMemoryLedgerStore` in apps. Do **not** change hashed amount column types to numeric.

## Entry ids

`post({ id })` takes an optional opaque string key: non-empty, trimmed, at most 64 characters. Omit `id` to keep UUID v7. Invalid ids throw `LEDGER_ENTRY_ID_INVALID`. Postgres `hcl_entries.id` is `text`; upgrade SQL is in `docs/hash-chained-ledger/adapters.md`.


