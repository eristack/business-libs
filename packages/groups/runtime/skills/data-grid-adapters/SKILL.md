---
name: data-grid-adapters
description: >
  @eristack/runtime/data-grid adapters: drizzle executeDrizzleList + columnsFromSource,
  prisma executePrismaList + columnsFromPrismaFields (app-owned models; decimal CAST raw path),
  buildDrizzleQuery,
  rest createDataGridListAction + {items,pageInfo,query}, express middleware,
  nest DataGridModule + ParseDataGridPipe, client createDataGridClient,
  react useDataGridController (draft/commit filter rows) + useDataGridList,
  validateRegisterRouteSearch (empty URL stays empty) + useRegisterDataGridSync /
  useLocalRegisterDataGridSync / useSyncGridQueryToUrl / useRouteSearchGridBoot
  with router adapter { search, navigate },
  react-table useDataGridTable (@tanstack/react-table v9 manual server table).
  Use when wiring list HTTP/SQL/UI shells.
metadata:
  type: adapter
  library: '@eristack/runtime/data-grid'
sources:
  - 'eristack/business-libs:packages/service/data-grid/docs/wiring-production.md'
---

# @eristack/runtime/data-grid — Adapters

Next file is `docs/wiring-production.md` only. Headless — apps inject `db`, `fetch`, headers, and UI.

| Entry | Export |
| --- | --- |
| `/drizzle` | `executeDrizzleList`, `columnsFromSource`, `buildDrizzleQuery` |
| `/prisma` | `executePrismaList`, `columnsFromPrismaFields`, `buildPrismaWhere` (decimal → raw SQL; pgsql qualifies `current_schema()` for raw lists) |
| `/rest` | `createDataGridListAction`, `toDataGridBody` |
| `/express` | `createDataGridMiddleware` |
| `/nest` | `DataGridModule`, `ParseDataGridPipe` |
| `/client` | `createDataGridClient` |
| `/react` | `useDataGridController`, `useDataGridList` (draft/commit + TanStack Query; wraps `/client`); register URL sync: `validateRegisterRouteSearch` (empty URL stays empty), `useRegisterDataGridSync`, `useLocalRegisterDataGridSync`, `useSyncGridQueryToUrl`, `useRouteSearchGridBoot` — pass `{ search, navigate }` |
| `/react-table` | `useDataGridTable`, `dataGridTableFeatures`, sort/page mappers → TanStack Table v9 manual mode |

```tsx
const list = useDataGridList({ schema, client, controller, scope: ["orders"] });
const table = useDataGridTable({ list, columns, features: dataGridTableFeatures });
// rows: list.items; sort/page → controller; manualSorting + manualPagination
```

**Split:** app owns the SQL projection (joins / `SUM` / `COUNT`); library runs filter/sort/count/page via `executeDrizzleList`.

Requires app-owned `QueryClientProvider`. React never calls `fetch` directly.

