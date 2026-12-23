---
title: Getting started
description: Compose a location and post receipts/issues
---

# Getting started

```bash
pnpm add @eristack/business
pnpm add @eristack/business drizzle-orm
```

## Wire the store (required default)

```ts
import { createStockMovement, locationIdFromParts } from "@eristack/business/stock-movement";
import {
  createDrizzleLedgerStore,
  createHashChainedLedgerTables,
} from "@eristack/business/stock-movement/drizzle";

const tables = createHashChainedLedgerTables("pgsql");
const stock = createStockMovement({
  store: createDrizzleLedgerStore({ db, tables }),
});
```

Prisma: `createPrismaLedgerStore(prisma)` from `@eristack/business/stock-movement/prisma` + the same `hash-chained-ledger` schema fragment (`hcl_*` tables).

## Compose location

```ts
const locationId = await locationIdFromParts([
  { key: "warehouseId", value: "WH-A" },
  { key: "zoneId", value: "Z-2" },
  { key: "machineId", value: "CNC-1" },
]);
// Order of parts does not matter — keys are sorted before hashing.
```

## Post movements

```ts
await stock.append({
  locationId,
  lotId: "LOT-1",
  ownerId: "SKU-9", // opaque; optional
  openingBalance: "0",
  inAmount: "100",
  entryType: "receipt",
  entryTypeId: "gr-1",
});

await stock.append({
  locationId,
  lotId: "LOT-1",
  ownerId: "SKU-9",
  outAmount: "40",
  entryType: "issue",
  entryTypeId: "gi-1",
});

const snap = await stock.snapshot({
  locationId,
  lotId: "LOT-1",
  ownerId: "SKU-9",
});
// snap.balance === "60"

await stock.verify({ locationId, lotId: "LOT-1", ownerId: "SKU-9" });
```

## Retry-safe posting

Pass **`idempotencyKey`** when the same GR line might post twice (HTTP retry, outbox worker):

```ts
await stock.append({
  locationId,
  lotId: "LOT-1",
  inAmount: "10",
  entryType: "goods_receipt",
  entryTypeId: "gr-line-1",
  idempotencyKey: "gr-100-line-1",
});
// Second append with the same key returns the first entry — balance unchanged.
```

Procurement transition rules: `@eristack/ai-knowledge` → `knowledge/pbac-transitions.md`.

Unit tests may import `createMemoryLedgerStore` from
`@eristack/business/hash-chained-ledger` — never as the deployed default.

## Upgrading ledger entry ids

Stock-movement appends to the shared hash-chained ledger table (apps often rename the prefix to `stock`). `append({ id })` uses the same opaque text key. Postgres migration SQL is in `docs/hash-chained-ledger/adapters.md` § Upgrading ledger entry ids.

