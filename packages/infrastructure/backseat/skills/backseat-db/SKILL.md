---
name: backseat-db
description: >
  @eristack/backseat/db: TanStack DB collections wired to the Backseat engine —
  backseatCollectionOptions sync + optimistic mutations, createBackseatDb,
  queryBackseatCollectionOptions for TanStack Query apps, subscribe-driven resync,
  and @eristack/backseat/db/react live queries.
metadata:
  type: core
  library: "@eristack/backseat"
sources:
  - "eristack/business-libs:packages/infrastructure/backseat/docs/tanstack-db.md"
---

# Backseat + TanStack DB

Canonical client data layer for prototypes: collections mirror `handlers.*` and stay live via `backseat.subscribe()`.

## When to use

- New Backseat screens — prefer `@eristack/backseat/db` over raw Query hooks
- Optimistic inserts/updates/deletes with rollback when controllers throw
- Live queries (`useLiveQuery`, joins, `where` / `orderBy`)

## Package map

| Import | Use |
| --- | --- |
| `@eristack/backseat/db` | `backseatCollectionOptions`, `createBackseatDb`, `queryBackseatCollectionOptions` |
| `@eristack/backseat/db/react` | `BackseatDbProvider`, `useBackseatCollection`, `useLiveQuery`, `eq`, … |
| `@eristack/backseat/devtools-plugin` | `backseatDevtoolsPlugin(backseat)` for TanStack Devtools |
| `@eristack/backseat/react` | `BackseatProvider` (engine context) — still required |
| `@eristack/backseat` | `createBackseat`, `subscribe`, `idFieldForCollection` |

## Default wiring

```ts
import { createBackseat } from "@eristack/backseat";
import { createMemoryBackseatStore } from "@eristack/backseat/testing";
import { backseatCollectionOptions, createBackseatDb } from "@eristack/backseat/db";

const api = createBackseat({
  store: createMemoryBackseatStore(),
  collections: { products: { idField: "id" } },
});

const db = createBackseatDb(api, {
  products: backseatCollectionOptions({ backseat: api, collection: "products" }),
});

await db.preloadAll();
```

```tsx
import { BackseatProvider } from "@eristack/backseat/react";
import { BackseatDbProvider } from "@eristack/backseat/db/react";

function ProductListScreen() {
  return null;
}

export function App() {
  return (
    <BackseatProvider backseat={api}>
      <BackseatDbProvider db={db}>
        <ProductListScreen />
      </BackseatDbProvider>
    </BackseatProvider>
  );
}
```

```tsx
const products = useBackseatCollection("products");
const { data } = useLiveQuery((q) =>
  q.from({ product: products }).where(({ product }) => eq(product.active, true)),
);
```

## Mutations

```ts
const tx = products.insert({ id: "p1", name: "Desk", active: true });
await tx.when("settled");
```

Handlers run on the Backseat engine; sync echoes the authoritative row.

## Graduation

Swap `backseatCollectionOptions` for `queryCollectionOptions` (REST) or another adapter — keep collection name and live queries. See `docs/graduation.md`.

## Classic Query

`@eristack/backseat/react` hooks remain for legacy screens; do not mix both patterns for the same collection without invalidation discipline.