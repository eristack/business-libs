---
name: financial-ledger-adapters
description: >
  @eristack/business/financial-ledger/drizzle re-exports the hash-chained-ledger store.
  Load @eristack/business/hash-chained-ledger#hash-chained-ledger-adapters for that
  contract; this skill is the GL post() wiring.
metadata:
  type: adapter
  library: "@eristack/business/financial-ledger"
sources:
  - "eristack/business-libs:packages/capability/financial-ledger/docs/getting-started.md"
---

# Financial ledger adapters

Store tables and `createDrizzleLedgerStore` are `@eristack/business/hash-chained-ledger/drizzle`, re-exported here. Prisma: `createPrismaLedgerStore` from `@eristack/business/financial-ledger/prisma`.

```ts
import { createFinancialLedger } from "@eristack/business/financial-ledger";
import {
  createDrizzleLedgerStore,
  createHashChainedLedgerTables,
} from "@eristack/business/financial-ledger/drizzle";
import { Money } from "@eristack/primitives/money";

const tables = createHashChainedLedgerTables("pgsql");
const store = createDrizzleLedgerStore({ db, tables });
const ledger = createFinancialLedger({ store });

await ledger.post({
  accountId: "cash",
  currency: "USD",
  inAmount: Money.of("100", "USD"),
  entryType: "payment",
  entryTypeId: "pay_1",
});
```

## Upgrading ledger entry ids

`hcl_entries.id` is an opaque text key. Upgrade notes: `docs/hash-chained-ledger/adapters.md` § Upgrading ledger entry ids.

```sql
ALTER TABLE hcl_entries
  ALTER COLUMN id TYPE text USING id::text;
```


