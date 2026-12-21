import type { PaginationState, SortingState } from "@tanstack/react-table";
import type { DataGridPage, OffsetPage, SortClause } from "../core/types.js";

/** TanStack `SortingState` → data-grid `SortClause[]` (column `id` = field name). */
export function sortingToDataGridSorts(sorting: SortingState): SortClause[] {
  return sorting.map((column) => ({
    field: column.id,
    dir: column.desc ? "desc" : "asc",
  }));
}

/** data-grid `SortClause[]` → TanStack `SortingState`. */
export function dataGridSortsToSorting(sorts: readonly SortClause[]): SortingState {
  return sorts.map((sort) => ({
    id: sort.field,
    desc: sort.dir === "desc",
  }));
}

/** TanStack pagination (0-based `pageIndex`) → data-grid page (offset or cursor). */
export function paginationToPage(
  pagination: PaginationState,
  current: DataGridPage,
): DataGridPage {
  if (current.mode === "cursor") {
    return {
      mode: "cursor",
      cursor: current.cursor ?? null,
      limit: pagination.pageSize,
    };
  }
  const page: OffsetPage = {
    mode: "offset",
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
  };
  return page;
}

/** data-grid page → TanStack `PaginationState` (cursor uses `pageIndex` 0 and `pageSize` = `limit`). */
export function pageToPagination(page: DataGridPage): PaginationState {
  if (page.mode === "cursor") {
    return { pageIndex: 0, pageSize: page.limit };
  }
  return { pageIndex: page.page - 1, pageSize: page.pageSize };
}