---
title: TanStack Table
description: Optional @tanstack/react-table v9 adapter for server-driven data-grid lists
sidebar_position: 8
---

# TanStack Table (v9)

Optional bridge from [`useDataGridList`](./http-and-ui.md#react-tanstack-query--headless-controller) to [`@tanstack/react-table`](https://tanstack.com/table) **v9** for markup you already built around Table. Install the peer in your app (`@tanstack/react-table` ^9); the runtime package only references it optionally.

## When to use

| Stay on `/data-grid/react` | Add `/data-grid/react-table` |
| --- | --- |
| Fully custom list UI | You render with TanStack Table v9 (`useTable`, `FlexRender`, …) |
| No Table dependency | Server sort + page already come from the data-grid controller |

Filtering and search stay on the data-grid controller (filter modal, `commitSearch`). The adapter sets **`manualSorting`**, **`manualPagination`**, and **`manualFiltering`** — Table does not fetch or filter rows.

## Wiring

```tsx
import { useDataGridController, useDataGridList } from "@eristack/runtime/data-grid/react";
import {
  createColumnHelper,
  useDataGridTable,
  dataGridTableFeatures,
} from "@eristack/runtime/data-grid/react-table";

const features = dataGridTableFeatures;
const helper = createColumnHelper<typeof features, OrderRow>();
const columns = helper.columns([
  helper.accessor("number", { header: "Number" }),
  helper.accessor("status", { header: "Status", enableSorting: true }),
]);

function OrdersTable() {
  const controller = useDataGridController({ schema: orderGridSchema });
  const list = useDataGridList({
    schema: orderGridSchema,
    client,
    controller,
    scope: ["orders"],
  });

  const table = useDataGridTable({ list, columns, features });

  return (
    <table>
      <thead>
        {table.getHeaderGroups().map((hg) => (
          <tr key={hg.id}>
            {hg.headers.map((header) => (
              <th key={header.id}>
                {header.isPlaceholder ? null : (
                  <table.FlexRender header={header} />
                )}
              </th>
            ))}
          </tr>
        ))}
      </thead>
      <tbody>
        {table.getRowModel().rows.map((row) => (
          <tr key={row.id}>
            {row.getAllCells().map((cell) => (
              <td key={cell.id}>
                <table.FlexRender cell={cell} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
```

- **Rows:** `list.items` (current server page).
- **Row count / page count:** from offset `pageInfo.total` / `totalPages` when present.
- **Sort:** header sort → `commitSorts` on the controller (multi-sort enabled).
- **Page:** offset → `setPage` / `setPageSize`; cursor → `setCursor` when Table changes page index and `pageInfo` exposes next/prev cursors (page size changes on cursor pages are not committed yet).

## Pure mappers

Export paths for tests and custom glue:

- `sortingToDataGridSorts` / `dataGridSortsToSorting`
- `paginationToPage` / `pageToPagination` (offset 1-based page ↔ 0-based `pageIndex`)

## v9 notes

Use `useTable` with an explicit `features` object (`dataGridTableFeatures` or your own `tableFeatures({ rowSortingFeature, rowPaginationFeature, … })`). Controlled slices use `state` + `onSortingChange` / `onPaginationChange` (see TanStack Table v9 table-state docs).