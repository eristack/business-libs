---
title: Getting started
description: FIFO receive/issue with Postgres stores
---

# Getting started

```bash
pnpm add @eristack/business
pnpm add drizzle-orm
# Prisma path: also @eristack/prisma + generated client
```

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

await engine.receive({
  key,
  qty: "10",
  unitCost: "5",
  entryTypeId: "po-1",
  layerId: "layer-1",
});

const issued = await engine.issue({
  key,
  qty: "4",
  entryTypeId: "so-1",
});
// issued.result.totalCost === "20"

await engine.verify(key); // { qty: true, value: true }
```

## Prisma

Definitions under `packages/groups/business/schema/`; committed `*.generated.ts` via `eristack-schema generate`.

Compose **two** provider fragments: `@eristack/business/hash-chained-ledger/prisma/schema.postgresql.prisma` and `@eristack/business/valuations/prisma/schema.postgresql.prisma` (`val_cost_layers`, `moneyAmountColumn` spread in Drizzle only).

```ts
import { createValuationEngine } from "@eristack/business/valuations";
import {
  createPrismaLedgerStore,
  createPrismaLayerStore,
} from "@eristack/business/valuations/prisma";

const engine = createValuationEngine({
  method: "fifo",
  ledger: { store: createPrismaLedgerStore(prisma) },
  layers: createPrismaLayerStore(prisma),
});
```

## Cost layer columns

`createValuationLayerTables` stores layers with **shared row `currency`** and
`unitCostAmount` (SQL `unit_cost_amount`, numeric via `@eristack/primitives/money/drizzle`).
The value hash chain still uses decimal **text** inside hashed entries — do not
change ledger SQL types.

Core API `unitCost` remains a decimal string; Drizzle maps `unitCostAmount` ↔
`CostLayer.unitCost`.

`createMemoryLayerStore` / `createMemoryLedgerStore` are for Vitest only.

---

## Method picker (production)

Pass `method` into `createValuationEngine({ method, … })`. Choose once per valuation key (product/lot/currency); switching mid-life mixes policies — prefer period close or new key.

| Method | When to use | Issue order / cost basis | Required receive fields | Required issue fields | Test coverage |
| --- | --- | --- | --- | --- | --- |
| `fifo` | Default physical pick; oldest stock first; most audit-friendly | Oldest `receivedAt` first | `qty`, `unitCost`, `currency`, `receivedAt`, `layerId` | `qty` | **Unit tested** (`receiveIntoLayers` / engine) |
| `lifo` | Tax/policy choice where newest cost hits COGS first (not auto-compliance) | Newest `receivedAt` first | Same as FIFO | `qty` | **Unit tested** (`methods.adversarial.test.ts`) |
| `fefo` | Expiry-driven (F&B, pharma, chemicals) | Earliest `expiresAt`, then `receivedAt` | + **`expiresAt`** on receive | `qty` | **Unit tested** (`methods.adversarial.test.ts`) |
| `hifo` | Intentionally maximize COGS (rare; policy-driven) | Highest `unitCost` first | Same as FIFO | `qty` | **Unit tested** (`methods.adversarial.test.ts`) |
| `lofo` | Minimize COGS on issue (promotional / policy) | Lowest `unitCost` first | Same as FIFO | `qty` | **Unit tested** (`methods.adversarial.test.ts`) |
| `movingAverage` | Single blended layer; smooth COGS; high transaction volume | One layer at rolling average | `qty`, `unitCost`, `currency`, `receivedAt`, `layerId` | `qty` | **Unit tested** (average update) |
| `weightedAverage` | Same engine path as moving average (perpetual weighted blend) | Same as moving average | Same as moving average | `qty` | **Unit tested** (same path as `movingAverage`) |
| `standardCost` | Fixed standard/BOM cost; variances elsewhere in GL | Issues at layer `unitCost` (standard stored on receive) | + optional **`standardUnitCost`** override | `qty` | **Unit tested** (`methods.adversarial.test.ts`) |
| `specificIdentification` | Serial numbers, consignment, named batch pick | Exact layer by id | Same as FIFO | **`layerId`** + `qty` | **Unit tested** (`methods.adversarial.test.ts`) |

### Quick decision

| Business need | Prefer |
| --- | --- |
| Warehouse pick matches receipt order | `fifo` |
| Sell soonest expiry | `fefo` |
| Smooth COGS, one average layer | `movingAverage` |
| Fixed BOM cost | `standardCost` |
| User picks exact batch/serial | `specificIdentification` |

### Audit note

**Drizzle integration** (`tests/drizzle.integration.test.ts`): all nine `ValuationMethod` values through `createDrizzleLayerStore` + hash-chained ledger (integration profile). Unit depth: `methods.adversarial.test.ts`. Run `pnpm --filter @eristack/business/valuations test` before changing method ordering.

Details: [Methods](./methods.md) · Dual chains: [Concepts](./concepts.md).


