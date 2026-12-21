---
title: Getting started
description: Wire Backseat with TanStack DB (and optional classic Query hooks)
---

# Getting started

End-to-end setup for a frontend-first document prototype.

## Install (TanStack DB)

```bash
pnpm add @eristack/backseat @tanstack/db @tanstack/react-db react
```

Subpaths (`/db`, `/db/react`, `/store`, `/react`, `/seeds`) ship from the same package.

See the full guide: [TanStack DB](./tanstack-db.md).

### Minimal TanStack DB stack

```ts
import { createBackseat } from "@eristack/backseat";
import { createIndexedDbBackseatStore } from "@eristack/backseat/store";
import { backseatCollectionOptions, createBackseatDb } from "@eristack/backseat/db";
import { createErpDemoSnapshot } from "@eristack/backseat/seeds";

export const api = createBackseat({
  store: createIndexedDbBackseatStore({ dbName: "demo-erp" }),
  baseUrl: "/api",
  seed: createErpDemoSnapshot,
  collections: { products: {}, partners: {} },
});

export const db = createBackseatDb(api, {
  products: backseatCollectionOptions({ backseat: api, collection: "products" }),
  partners: backseatCollectionOptions({ backseat: api, collection: "partners" }),
});
```

```tsx
import { BackseatProvider } from "@eristack/backseat/react";
import { BackseatDbProvider } from "@eristack/backseat/db/react";

<BackseatProvider backseat={api}>
  <BackseatDbProvider db={db}>
    <App />
  </BackseatDbProvider>
</BackseatProvider>
```

## Classic TanStack Query hooks

Optional peer — use when you are not adopting collections yet.

```bash
pnpm add @tanstack/react-query
```

## Recommended file layout

```text
src/
  backseat/
    api.ts           createBackseat + export singleton
    controllers.ts   registerRoute / registerAction (complex logic)
    bootstrap.ts     reseed on app start (dev)
  app/
    providers.tsx    BackseatProvider + Devtools
  features/
    products/
      use-products.ts   Query hooks (handlers or useBackseatList)
```

Keep **engine wiring** in `backseat/` and **feature hooks** next to screens.

## 1 · Create the engine

`src/backseat/api.ts`:

```ts
import { createBackseat } from "@eristack/backseat";
import { createIndexedDbBackseatStore } from "@eristack/backseat/store";
import { createErpDemoSnapshot } from "@eristack/backseat/seeds";

export const api = createBackseat({
  store: createIndexedDbBackseatStore({ dbName: "demo-erp" }),
  baseUrl: "/api",
  seed: createErpDemoSnapshot,
  collections: {
    partners: {},
    products: {},
    jobs: {},
  },
});
```

This registers CRUD for each collection:

| HTTP | Handler |
| --- | --- |
| `GET /api/products` | `api.handlers.products.list()` |
| `POST /api/products` | `api.handlers.products.create(body)` |
| `GET /api/products/:id` | `api.handlers.products.get(id)` |
| `PATCH /api/products/:id` | `api.handlers.products.patch(id, body)` |
| `DELETE /api/products/:id` | `api.handlers.products.delete(id)` |

Collection **name** (store key) and REST **path** can differ:

```ts
collections: {
  jobs: { path: "operations/jobs" },
},
// → GET /api/operations/jobs
// → api.handlers.jobs.* (store key unchanged)
```

## 2 · Bootstrap seed data

`src/backseat/bootstrap.ts`:

```ts
import { api } from "./api.js";

let booted = false;

/** Idempotent dev bootstrap — seeds only when store is empty. */
export async function ensureBackseatSeeded() {
  if (booted) return;
  const collections = await api.store.listCollections();
  if (collections.length === 0) {
    await api.reseed();
  }
  booted = true;
}
```

Call from app entry:

```ts
await ensureBackseatSeeded();
```

Or always re-seed in dev (destructive):

```ts
if (import.meta.env.DEV) await api.reseed();
```

### Horizon A document spine (optional)

Document ERP prototypes can mount pbac, epoch, qups, and jwt in one call:

```ts
import { registerHorizonDocumentSpine } from "@eristack/backseat/seeds";

await registerHorizonDocumentSpine(api, {
  pbac,
  jwt: { jwtAuth, basePath: "/auth" },
  afterCore: (backseat) => {
    /* data-grid list routes, doc-specific controllers */
  },
});
```

Install the optional peers you use (`@eristack/access/pbac`, `@eristack/runtime/epoch`, `@eristack/business/qups`, `@eristack/access/jwt-auth`). Full map: `@eristack/ai-knowledge#package-relationships`.

## 3 · Register custom controllers

Move non-CRUD logic to `src/backseat/controllers.ts`:

```ts
import { api } from "./api.js";

export function registerBackseatControllers() {
  api.registerRoute({
    method: "POST",
    path: "/operations/jobs/:id/submit",
    name: "submit-job",
    handler: async (ctx) => {
      const job = await ctx.store.get("jobs", ctx.params.id);
      if (!job) {
        return { status: 404, body: { error: { code: "NOT_FOUND", message: "Job not found" } } };
      }
      const updated = await ctx.store.update("jobs", ctx.params.id, {
        status: "submitted",
      });
      return { status: 200, body: updated };
    },
  });

  api.registerAction("operations.openJobsByPartner", async ({ input, store }) => {
    const { partnerId } = input as { partnerId: string };
    return store.list("jobs", {
      where: { partnerId, status: "submitted" },
    });
  });
}

registerBackseatControllers();
```

Import `./controllers.js` once from `api.ts` or app bootstrap.

## 4 · TanStack Query — lists

**Option A — direct handlers (most control):**

```ts
import { useQuery } from "@tanstack/react-query";
import { api } from "@/backseat/api";

export function useSubmittedJobs() {
  return useQuery({
    queryKey: ["jobs", { status: "submitted" }],
    queryFn: () =>
      api.handlers.jobs.list({ where: { status: "submitted" } }),
  });
}
```

**Option B — React helpers (inside `BackseatProvider`):**

```tsx
import { useBackseatList } from "@eristack/backseat/react";

export function ProductList() {
  const { data, isLoading } = useBackseatList("products", {
    sort: "name",
    order: "asc",
  });
  if (isLoading) return null;
  return (
    <ul>
      {data?.map((p) => (
        <li key={String(p.id)}>{String(p.name)}</li>
      ))}
    </ul>
  );
}
```

**Option C — named actions:**

```ts
useQuery({
  queryKey: ["open-jobs", partnerId],
  queryFn: () => api.invoke("operations.openJobsByPartner", { partnerId }),
});
```

## 5 · Mutations

```tsx
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/backseat/api";

export function useCreateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { id: string; name: string; sku: string }) =>
      api.handlers.products.create(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["products"] });
    },
  });
}
```

Or `useBackseatCreate("products")` from `@eristack/backseat/react` — invalidates list keys automatically.

## 6 · App providers

`src/app/providers.tsx`:

```tsx
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BackseatProvider, BackseatDevtools } from "@eristack/backseat/react";
import { api } from "@/backseat/api";

const queryClient = new QueryClient();

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <BackseatProvider backseat={api}>
        {children}
        {import.meta.env.DEV ? <BackseatDevtools position="bottom-right" /> : null}
      </BackseatProvider>
    </QueryClientProvider>
  );
}
```

## 7 · Optional fetch shim

When migrating from `fetch`-based client code:

```ts
const res = await api.fetch("/api/products?status=approved");
const items = await res.json();
```

Prefer handlers for new code — fewer moving parts, easier graduation.

## Tests

Always use the memory store in Node/Vitest:

```ts
import { createBackseat } from "@eristack/backseat";
import { createMemoryBackseatStore } from "@eristack/backseat/testing";

const api = createBackseat({
  store: createMemoryBackseatStore(),
  collections: { products: {} },
});

await api.handlers.products.create({ id: "p1", name: "Desk" });
expect(await api.handlers.products.list()).toHaveLength(1);
```

Never call `createIndexedDbBackseatStore()` in unit tests — IndexedDB is unavailable in Node.

## Next steps

- [Controllers](./controllers.md) — approval flows, splat routes, cross-collection rules
- [Devtools](./devtools.md) — insert fixtures without code changes
- [Graduation](./graduation.md) — hand off to real backend + Drizzle
- [API reference](./api-reference.md) — full type surface



