---
name: data-grid-adapters
description: >
  @eristack/runtime/data-grid adapters: drizzle executeDrizzleList + columnsFromSource
  (app owns joins/aggregates; library runs filter/sort/count/page), buildDrizzleQuery,
  rest createDataGridListAction + {items,pageInfo,query}, express middleware,
  nest DataGridModule + ParseDataGridPipe, client createDataGridClient,
  react useDataGridController (draft/commit filter rows) + useDataGridList.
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
| `/rest` | `createDataGridListAction`, `toDataGridBody` |
| `/express` | `createDataGridMiddleware` |
| `/nest` | `DataGridModule`, `ParseDataGridPipe` |
| `/client` | `createDataGridClient` |
| `/react` | `useDataGridController`, `useDataGridList` (draft/commit + TanStack Query; wraps `/client`) |

**Split:** app owns the SQL projection (joins / `SUM` / `COUNT`); library runs filter/sort/count/page via `executeDrizzleList`.

Requires app-owned `QueryClientProvider`. React never calls `fetch` directly.

