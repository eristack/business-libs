---
name: data-grid-core
description: >
  Pure @eristack/runtime/data-grid: createDataGrid, parse/serialize JSON search params
  (TanStack Router–aligned filters/sorts; register lists keep an empty URL empty via
  `validateRegisterRouteSearch` on `/react`), decimal/money field types for string
  amount sort/filter without Number(), toSearch/fromSearch, advanced vs search
  modes, filter ops, multi-sort, offset/cursor pagination, applyInMemory.
  Use for dynamic list queries without HTTP or Drizzle.
metadata:
  type: core
  library: '@eristack/runtime/data-grid'
sources:
  - 'eristack/business-libs:packages/service/data-grid/docs/getting-started.md'
---

# @eristack/runtime/data-grid — Core

Docs: Introduction, Getting started, Concepts, Querying, URL & Router.

```ts
import { createDataGrid, toSearch, fromSearch } from "@eristack/runtime/data-grid";

const grid = createDataGrid(schema);
const query = grid.parse(urlSearchParams); // JSON filters/sorts in URL
const page = grid.applyInMemory(rows, query);

const search = toSearch(query);
const again = fromSearch(search, schema);
```

## Do not use data-grid when

- Tiny household registers (~20 rows) — TanStack Query + a table is enough; skip HTTP list adapters and `createDataGrid` unless filters/sorts grow.
- Single static list with no URL-synced filters — plain `useQuery` + sort in memory.

## Contract

- Schema is an **allow-list** (filterable / sortable / searchable flags)
- **`type: "decimal"` / `"money"`** — sort/filter decimal **strings** in `applyInMemory` without `Number()` (money unit prices). Use `type: "number"` only for true numeric columns.
- **`type: "wall"`** — ETD/ETA filters via `@eristack/primitives/timestamp` compare (set `timezone` on the field def). Never `Date.parse` wall locals.
- **`executeBackseatList`** (`@eristack/backseat/modules/data-grid` (deprecated, see docs)) — IndexedDB collection → `{ items, pageInfo, query }` with optional `prefilter` + `toRow` join.
- Modes **do not mix**: `advanced` uses `filters`; `search` uses `q`
- Result envelope: `{ items, pageInfo, query }`

## URL wire (JSON)

- `filters` — JSON `FilterNode` (object in Router; string on HTTP)
- `sorts` — JSON `[{ field, dir }]`
- `mode` / `q` / `page` / `pageSize` / `pageMode` / `cursor` / `limit`

## Ops

`eq` `neq` `gt` `gte` `lt` `lte` `contains` `notContains` `startsWith` `endsWith` `in` `notIn` `between` `notBetween` `isNull` `isNotNull` `isEmpty` `isNotEmpty`


