---
name: valuations-adapters
description: >
  @eristack/business/valuations/drizzle re-exports the hash-chained-ledger store and adds
  layer tables. Load @eristack/business/hash-chained-ledger#hash-chained-ledger-adapters
  for the chain contract; this skill is qty + value layer wiring.
metadata:
  type: adapter
  library: "@eristack/business/valuations"
sources:
  - "eristack/business-libs:packages/capability/valuations/docs/getting-started.md"
---

# Valuations adapters

Chain tables and `createDrizzleLedgerStore` are `@eristack/business/hash-chained-ledger/drizzle`, re-exported here. Layer tables are valuations-only. Prisma: compose hash-chained + valuations fragments; `createPrismaLedgerStore` + `createPrismaLayerStore` from `@eristack/business/valuations/prisma`.

```ts
import {
  createDrizzleLedgerStore,
  createDrizzleLayerStore,
  createHashChainedLedgerTables,
  createValuationLayerTables,
} from "@eristack/business/valuations/drizzle";

const tables = createHashChainedLedgerTables("pgsql");
const layerTable = createValuationLayerTables("pgsql");

const ledgerStore = createDrizzleLedgerStore({ db, tables });
const layers = createDrizzleLayerStore({ db, table: layerTable });
```

Need **both** entry/snapshot tables and the layer table — layers alone are not
enough for audit verify.

```ts
import { createValuationEngine } from "@eristack/business/valuations";

const engine = createValuationEngine({
  method: "fifo",
  ledger: { store: ledgerStore },
  layers,
});

await engine.receive({
  key: { productId: "sku-1", lotId: "L1", currency: "USD" },
  qty: "10",
  unitCost: "12.50",
  entryTypeId: "po-1",
});
```

Layer rows: shared `currency` (ISO code) + `unitCostAmount` numeric column
(`unit_cost_amount` SQL) via `@eristack/primitives/money/drizzle`. Core `CostLayer.unitCost`
remains a decimal string amount.


