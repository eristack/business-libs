---
name: backseat-core
description: >
  @eristack/backseat: frontend-first in-browser REST engine — flexible registerRoute
  controllers, registerAction, splat paths, IndexedDB store, BackseatDevtools.
  Memory store for tests only. Agents peek at handlers/snapshots when backend is built later.
metadata:
  type: core
  library: "@eristack/backseat"
sources:
  - "eristack/business-libs:packages/infrastructure/backseat/docs/getting-started.md"
---

# Backseat core

Frontend-first **fake backend** in the browser — store + router + **your** controllers.

## When to use

- ERP UX before API exists
- Complex Query via `registerAction` or custom `registerRoute`
- Local dev with `<BackseatDevtools />` (insert, reset, re-seed, snapshot)
- Handoff artifacts for backend work (snapshots + controller source)

## When not to use

- Production persistence → Drizzle + Postgres
- Auth → `@eristack/access/jwt-auth`. `registerJwtAuthBackseat` does **not** mount `POST /auth/issue` unless `enableIssue: true` and `authorizeIssue` are set — that route signs a token for ANY subject.
- Rigid CRUD-only assumption → use custom controllers for workflows

## Package map

| Import | Use |
| --- | --- |
| `@eristack/backseat` | `createBackseat`, types, CRUD helpers |
| `@eristack/runtime/store/adapters` | `registerRestLikeRoutes`, REST bridge helpers |
| `@eristack/backseat/store` | `createIndexedDbBackseatStore()` — **browser default** |
| `@eristack/runtime/store/drizzle` | `createDrizzleBackseatStore` — Horizon B; sqlite needs `runSyncTransaction` + `sqlite` for `atomic()` |
| `@eristack/backseat/workshop` | `bootWorkshopServer` — headless API boot (no Vite import) |
| `@eristack/runtime/store/express` | `createMapDomainError`, `createErrorCatalog`, `createAsyncHandler` — Horizon B error envelope |
| `@eristack/runtime/store/nest` | `createDomainErrorExceptionFilter` — same mapping for Nest |
| `@eristack/backseat/testing` | Memory store; `assertRoutesSnapshotsEqual`, `assertDataGridEnvelope` for API mirror CI |
| `@eristack/backseat/db` | TanStack DB collections (`backseatCollectionOptions`, `createBackseatDb`) — **preferred** |
| `@eristack/backseat/db/react` | `useLiveQuery`, `BackseatDbProvider`, `useBackseatCollection` |
| `@eristack/backseat/devtools-plugin` | TanStack Devtools plugin for Backseat panel |
| `@eristack/backseat/react` | Provider, **classic** Query hooks, `BackseatDevtools` |
| `@eristack/backseat/seeds` | `createErpDemoBackseat()`, `createErpDemoSnapshot()` |
| `@eristack/runtime/store/client` | `patchDocumentWithExpectedVersion`, `withExpectedVersion` — optimistic PATCH from TanStack Query cache |

## Default wiring

```ts
import { createErpDemoBackseat } from "@eristack/backseat/seeds";

const api = createErpDemoBackseat(); // memory in tests; IndexedDB in browser
await api.reseed();
// POST /api/purchase-orders/:id/submit | approve registered
```

Or wire manually:

```ts
const api = createBackseat({
  store: createIndexedDbBackseatStore({ dbName: "my-app" }),
  baseUrl: "/api",
  seed: createErpDemoSnapshot,
  collections: { products: {}, purchaseOrders: {} },
});
```

## Controller surfaces

1. **CRUD shortcuts** — `api.handlers.{collection}.list/get/create/patch/delete`
2. **`store.atomic(tx => …)`** — multi-collection writes (job + cost sheet); epoch bump **after** commit
3. **`listRoutes()` / `routesSnapshot()`** — route inventory for Horizon B; Devtools Routes tab
4. **`jsonError()` / `versionConflict()`** — standard `{ error: { code, message } }` envelope
5. **HTTP** — `registerRoute({ method, path, handler })` — use `ctx.json()`, `ctx.query()`, splat `/*`
6. **Named** — `registerAction(name, fn)` + `api.invoke(name, input)`

CRUD collections are optional convenience — not the ceiling.

## TanStack DB

Load `@eristack/backseat#backseat-db` for collections, live queries, and optimistic mutations. Engine `subscribe()` feeds collection sync.

## TanStack Query (classic)

```ts
// Handlers
useQuery({ queryKey: ["products"], queryFn: () => api.handlers.products.list() });

// Actions
useQuery({
  queryKey: ["open-pos", supplierId],
  queryFn: () => api.invoke("operations.openJobsByPartner", { supplierId }),
});
```

React hooks: `useBackseatList`, `useBackseatGet`, `useBackseatCreate`, `useBackseatPatch`, `useBackseatDelete` inside `BackseatProvider`.

## Devtools

```tsx
{process.env.NODE_ENV !== "production" ? <BackseatDevtools position="bottom-right" /> : null}
```

Reset, re-seed (`createBackseat({ seed })`), insert JSON docs, export/import snapshot.

## Tests

`createMemoryBackseatStore()` only — never IndexedDB in Node.

## Graduation

Swap `queryFn` to real REST client; keep query keys. Agents read `controllers.ts` + snapshots — **no** shared OpenAPI contract from Backseat.

Full guides: `docs/controllers.md`, `docs/graduation.md`, `docs/api-reference.md`.


