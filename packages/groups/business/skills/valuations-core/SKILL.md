---
name: valuations-core
description: >
  @eristack/business/valuations: FIFO/LIFO/FEFO/HIFO/LOFO/movingAverage/weightedAverage/
  standardCost/specificIdentification with dual qty/value hash chains. Default
  stores are Drizzle ledger + Drizzle layers — memory is tests only.
metadata:
  type: core
  library: "@eristack/business/valuations"
sources:
  - "eristack/business-libs:packages/capability/valuations/docs/concepts.md"
  - "eristack/business-libs:packages/capability/valuations/docs/methods.md"
  - "eristack/business-libs:packages/capability/valuations/docs/getting-started.md"
---

# Valuations core

```ts
import { createValuationEngine } from "@eristack/business/valuations";
import {
  createDrizzleLedgerStore,
  createDrizzleLayerStore,
  createHashChainedLedgerTables,
  createValuationLayerTables,
} from "@eristack/business/valuations/drizzle";

const engine = createValuationEngine({
  method: "fifo",
  ledger: {
    store: createDrizzleLedgerStore({
      db,
      tables: createHashChainedLedgerTables("pgsql"),
    }),
  },
  layers: createDrizzleLayerStore({
    db,
    table: createValuationLayerTables("pgsql"),
  }),
});

const key = { productId: "SKU-1", lotId: "L1", currency: "USD" };
await engine.receive({ key, qty: "10", unitCost: "5", entryTypeId: "po-1", layerId: "layer-1" });
await engine.issue({ key, qty: "4", entryTypeId: "so-1" });
await engine.verify(key);
```

`createMemoryLayerStore` / `createMemoryLedgerStore` — Vitest/demos only.

## Layer ids

`receive({ layerId })` takes an optional opaque string key: non-empty, trimmed, at most 64 characters. Omit `layerId` to keep UUID v7. Invalid ids throw `ValuationLayerIdInvalidError` (`VALUATION_LAYER_ID_INVALID`).

## Upgrading cost layer ids

`val_cost_layers.id` is an opaque text primary key. `unit_cost_amount` is `NOT NULL`. Postgres databases created from the earlier schema-first tables still have `id` as `uuid` with no SQL primary key. Convert in place:

```sql
ALTER TABLE val_cost_layers
  ALTER COLUMN id TYPE text USING id::text;

ALTER TABLE val_cost_layers
  ALTER COLUMN id SET NOT NULL;

ALTER TABLE val_cost_layers
  ADD PRIMARY KEY (id);

ALTER TABLE val_cost_layers
  ALTER COLUMN unit_cost_amount SET NOT NULL;
```

Full notes: package doc `docs/valuations/getting-started.md` § Upgrading cost layer ids.

