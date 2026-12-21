"use client";

import {
  useTable,
  type ColumnDef,
  type RowData,
  type TableOptions,
  type Updater,
} from "@tanstack/react-table";
import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import type { PageInfo } from "../core/types.js";
import type { UseDataGridListResult } from "../react/index.js";
import { dataGridTableFeatures, type DataGridTableFeatures } from "./features.js";
import {
  dataGridSortsToSorting,
  pageToPagination,
  paginationToPage,
  sortingToDataGridSorts,
} from "./mappers.js";

const EMPTY_ROWS: never[] = [];

function applyUpdater<T>(updater: Updater<T>, current: T): T {
  if (typeof updater === "function") {
    return (updater as (value: T) => T)(current);
  }
  return updater;
}

function rowCountFromPageInfo(pageInfo: PageInfo | null): number | undefined {
  if (!pageInfo || pageInfo.mode !== "offset") return undefined;
  return pageInfo.total;
}

function pageCountFromPageInfo(pageInfo: PageInfo | null): number | undefined {
  if (!pageInfo || pageInfo.mode !== "offset") return undefined;
  return pageInfo.totalPages;
}

export type UseDataGridTableOptions<TData extends RowData> = {
  list: UseDataGridListResult<TData>;
  columns: ColumnDef<DataGridTableFeatures, TData, unknown>[];
  features?: DataGridTableFeatures;
} & Omit<
  TableOptions<DataGridTableFeatures, TData>,
  | "features"
  | "columns"
  | "data"
  | "state"
  | "onSortingChange"
  | "onPaginationChange"
  | "manualSorting"
  | "manualPagination"
  | "manualFiltering"
  | "rowCount"
  | "pageCount"
>;

/**
 * TanStack Table v9 instance wired to `useDataGridList` / controller (server sort, page, rows).
 *
 * Sorting commits through the controller (`commitSorts` after draft sync). Pagination
 * calls `setPage` / `setPageSize` (offset) or `setCursor` when the table page index moves (cursor).
 *
 * Column/global filtering stay manual — use the data-grid filter modal / search commit APIs.
 */
export function useDataGridTable<TData extends RowData = RowData>(
  options: UseDataGridTableOptions<TData>,
) {
  const {
    list,
    columns,
    features = dataGridTableFeatures,
    ...rest
  } = options;

  const sortCommitPending = useRef(false);

  const sorting = useMemo(
    () => dataGridSortsToSorting(list.query.sorts),
    [list.query.sorts],
  );

  const pagination = useMemo(
    () => pageToPagination(list.query.page),
    [list.query.page],
  );

  const rowCount = rowCountFromPageInfo(list.pageInfo);
  const pageCount = pageCountFromPageInfo(list.pageInfo);

  const onSortingChange = useCallback(
    (updater: Updater<typeof sorting>) => {
      const next = applyUpdater(updater, sorting);
      list.setDraftSorts(sortingToDataGridSorts(next));
      sortCommitPending.current = true;
    },
    [list, sorting],
  );

  useLayoutEffect(() => {
    if (!sortCommitPending.current) return;
    sortCommitPending.current = false;
    list.commitSorts();
  });

  const onPaginationChange = useCallback(
    (updater: Updater<typeof pagination>) => {
      const current = pageToPagination(list.query.page);
      const next = applyUpdater(updater, current);
      const committedPage = list.query.page;

      if (committedPage.mode === "cursor") {
        if (next.pageSize !== current.pageSize) {
          return;
        }
        const info = list.pageInfo;
        if (info?.mode !== "cursor") return;
        if (next.pageIndex > current.pageIndex && info.nextCursor) {
          list.setCursor(info.nextCursor);
        } else if (next.pageIndex < current.pageIndex && info.prevCursor) {
          list.setCursor(info.prevCursor);
        }
        return;
      }

      const mapped = paginationToPage(next, committedPage);
      if (mapped.mode !== "offset") return;

      if (mapped.pageSize !== committedPage.pageSize) {
        list.setPageSize(mapped.pageSize);
      } else if (mapped.page !== committedPage.page) {
        list.setPage(mapped.page);
      }
    },
    [list],
  );

  const data = list.items.length > 0 ? list.items : (EMPTY_ROWS as TData[]);

  return useTable<DataGridTableFeatures, TData>({
    features,
    columns,
    data,
    rowCount,
    pageCount,
    state: {
      sorting,
      pagination,
      columnFilters: [],
    },
    onSortingChange,
    onPaginationChange,
    manualSorting: true,
    manualPagination: true,
    manualFiltering: true,
    autoResetPageIndex: false,
    enableMultiSort: true,
    ...rest,
  });
}