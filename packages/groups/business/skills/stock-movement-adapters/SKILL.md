---
name: stock-movement-adapters
description: >
  @eristack/business/stock-movement/drizzle re-exports the hash-chained-ledger store.
  Load @eristack/business/hash-chained-ledger#hash-chained-ledger-adapters for that
  contract; this skill is the stock append() wiring.
metadata:
  type: adapter
  library: "@eristack/business/stock-movement"
sources:
  - "eristack/business-libs:packages/capability/stock-movement/docs/getting-started.md"
---

# Stock movement adapters

Store tables and `createDrizzleLedgerStore` are `@eristack/business/hash-chained-ledger/drizzle`, re-exported here. Prisma: `createPrismaLedgerStore` from `@eristack/business/stock-movement/prisma`.

```ts
import { createStockMovement } from "@eristack/business/stock-movement";
import {
  createDrizzleLedgerStore,
  createHashChainedLedgerTables,
} from "@eristack/business/stock-movement/drizzle";

const tables = createHashChainedLedgerTables("pgsql");
const store = createDrizzleLedgerStore({ db, tables });
const movement = createStockMovement({ store });

await movement.append({
  locationId: locationIdFromParts({ warehouseId: "wh1", binId: "a1" }),
  lotId: "lot-1",
  inAmount: "10",
  entryType: "receipt",
  entryTypeId: "grn-1",
});
```

Dialects: `"pgsql"` (prod), `"mysql"`, `"sqlite"` (real file for local/tests —
still not an in-memory Map).

## Upgrading ledger entry ids

Stock-movement uses the shared hash-chained ledger table. Postgres `id` is `text`. Upgrade SQL is in `docs/hash-chained-ledger/adapters.md` § Upgrading ledger entry ids.

```sql
ALTER TABLE stock_entries
  ALTER COLUMN id TYPE text USING id::text;
```

