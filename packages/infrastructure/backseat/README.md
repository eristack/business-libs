# @eristack/backseat

**Frontend-first fake backend** — store, router, flexible controllers, **TanStack DB** collections + live queries, classic TanStack Query hooks, and devtools for in-browser ERP prototypes.

## Install

```bash
pnpm add @eristack/backseat @tanstack/db @tanstack/react-db
```

## Quick example

```ts
import { createBackseat } from "@eristack/backseat";
import { createIndexedDbBackseatStore } from "@eristack/backseat/store";
import { createErpDemoSnapshot } from "@eristack/backseat/seeds";

export const api = createBackseat({
  store: createIndexedDbBackseatStore({ dbName: "demo-erp" }),
  baseUrl: "/api",
  seed: createErpDemoSnapshot,
  collections: { partners: {}, products: {}, purchaseOrders: {} },
});

await api.reseed();

import { backseatCollectionOptions, createBackseatDb } from "@eristack/backseat/db";

const db = createBackseatDb(api, {
  purchaseOrders: backseatCollectionOptions({
    backseat: api,
    collection: "purchaseOrders",
  }),
});
await db.preloadAll();
```

```tsx
import { BackseatProvider, BackseatDevtools } from "@eristack/backseat/react";
import { BackseatDbProvider, useLiveQuery, eq } from "@eristack/backseat/db/react";

<BackseatProvider backseat={api}>
  <BackseatDbProvider db={db}>
    <App />
    {import.meta.env.DEV ? <BackseatDevtools /> : null}
  </BackseatDbProvider>
</BackseatProvider>
```

## Docs

| Guide | Topic |
| --- | --- |
| [Overview](./docs/index.md) | Mental model, exports, comparisons |
| [Getting started](./docs/getting-started.md) | Full integration walkthrough |
| [TanStack DB](./docs/tanstack-db.md) | Collections, live queries, mutations |
| [Controllers](./docs/controllers.md) | Custom routes, actions, ERP patterns |
| [API reference](./docs/api-reference.md) | Types, methods, hooks |
| [Devtools](./docs/devtools.md) | Insert, reset, re-seed, snapshots |
| [Graduation](./docs/graduation.md) | Frontend-first → real backend |
| [Architecture](./docs/architecture.md) | Store / router / controller layers |
| [Vision](./docs/vision.md) | Goals and non-goals |

**Default store:** IndexedDB in browser · **Memory store:** unit tests only · **Not for production persistence.**
