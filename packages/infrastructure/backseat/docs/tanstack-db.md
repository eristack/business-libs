---
title: TanStack DB
description: Backseat collections, live queries, and optimistic mutations
---

# TanStack DB (canonical)

Backseat commits to **TanStack DB** for client data: typed collections, `useLiveQuery`, and optimistic `insert` / `update` / `delete` with rollback when handlers throw.

## Install

```bash
pnpm add @eristack/backseat @tanstack/db @tanstack/react-db
```

Optional: `@tanstack/query-db-collection` + `@tanstack/react-query` for the query-backed adapter. Devtools: `@tanstack/react-devtools`.

## Wire collections

```ts
import { createBackseat } from "@eristack/backseat";
import { createBackseatDb, backseatCollectionOptions } from "@eristack/backseat/db";

const api = createBackseat({
  store: createMemoryBackseatStore(), // or IndexedDB in the browser
  collections: { products: {} },
});

const db = createBackseatDb(api, {
  products: backseatCollectionOptions({ backseat: api, collection: "products" }),
});

await db.preloadAll();
```

`backseatCollectionOptions` syncs from `handlers.list()`, listens to `api.subscribe()` for engine changes, and confirms mutations via `handlers.create` / `patch` / `delete`. Set `getKey` when the collection `idField` is not `id`.

## React

```tsx
import { BackseatProvider } from "@eristack/backseat/react";
import {
  BackseatDbProvider,
  useLiveQuery,
  useBackseatCollection,
  eq,
} from "@eristack/backseat/db/react";

<BackseatProvider backseat={api}>
  <BackseatDbProvider db={db}>
    <ProductList />
  </BackseatDbProvider>
</BackseatProvider>
```

```tsx
function ProductList() {
  const products = useBackseatCollection("products");
  const { data } = useLiveQuery((q) =>
    q
      .from({ product: products })
      .where(({ product }) => eq(product.active, true))
      .select(({ product }) => ({ id: product.id, name: product.name })),
  );
  return <ul>{data?.map((row) => <li key={row.id}>{row.name}</li>)}</ul>;
}
```

Mutations: `products.insert(row)` then `await tx.when("settled")`. Failed handlers roll back optimistic rows automatically.

## Query-backed adapter

When the app already centers on TanStack Query:

```ts
import { QueryClient } from "@tanstack/react-query";
import { queryBackseatCollectionOptions } from "@eristack/backseat/db";

const queryClient = new QueryClient();
const db = createBackseatDb(api, {
  products: queryBackseatCollectionOptions({
    backseat: api,
    collection: "products",
    queryClient,
  }),
});
```

Engine `subscribe` events invalidate the list query so devtools / direct store writes refresh the collection.

## Live queries without React

```ts
import { createLiveQueryCollection, eq } from "@tanstack/db";

const active = createLiveQueryCollection((q) =>
  q.from({ product: db.collections.products }).where(({ product }) => eq(product.active, true)),
);
await active.preload();
```

## Devtools plugin

```tsx
import { TanStackDevtools } from "@tanstack/react-devtools";
import { backseatDevtoolsPlugin } from "@eristack/backseat/devtools-plugin";

<TanStackDevtools plugins={[backseatDevtoolsPlugin(api)]} />
```

Standalone `<BackseatDevtools />` still works.

## Cleanup & SSR

Call `db.cleanup()` when unmounting the engine (drops sync listeners and collection resources). For SSR, create the engine and collections only on the client; preload before rendering live queries, or hydrate from snapshots per TanStack DB SSR guidance.

## Testing

Use `createMemoryBackseatStore` and import from `../src` in Vitest — never `dist`. See `tests/backseat-db.test.ts` and `tests/backseat-subscribe.test.ts`.

## Classic TanStack Query

Hooks under `@eristack/backseat/react` remain supported; see [Getting started](./getting-started.md#classic-tanstack-query-hooks).

## Related

- [Graduation](./graduation.md) — swap `backseatCollectionOptions` for `queryCollectionOptions` (REST) with the same collection names
- [Architecture](./architecture.md)