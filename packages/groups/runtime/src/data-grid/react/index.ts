"use client";

export {
  useDataGridController,
  type DataGridController,
  type UseDataGridControllerOptions,
} from "./controller.js";

import { useDataGridController } from "./controller.js";

/** @deprecated Prefer `useDataGridController` (draft/commit). */
export const useDataGridQuery = useDataGridController;

export {
  dataGridQueryKey,
  useDataGridList,
  type UseDataGridListOptions,
  type UseDataGridListResult,
} from "./use-data-grid-list.js";

export { createDataGrid } from "../core/create-data-grid.js";
export {
  createEmptyFilterRow,
  createFilterRowId,
  filterRowsToNode,
  nodeToFilterRows,
  suggestedOpsForField,
  suggestedOpsForType,
  filterableFields,
  sortableFields,
  VALUELESS_OPS,
  resetPagination,
  withResetPagination,
  type FilterDraftRow,
} from "../core/filter-builder.js";

export {
  bootGridQueryFromRouteSearch,
  gridSearchAlreadySynced,
  hasGridSearchState,
  registerRouteSearchKey,
  serializeCommittedGridSearch,
  validateRegisterRouteSearch,
} from "./register-route-search.js";
export type {
  DataGridNavigateOptions,
  DataGridRouterAdapter,
} from "./router-adapter.js";
export { useSyncGridQueryToUrl } from "./use-sync-grid-query-to-url.js";
export { useRouteSearchGridBoot } from "./use-route-grid-boot.js";
export {
  useLocalRegisterDataGridSync,
  useRegisterDataGridSync,
  type UseRegisterDataGridSyncOptions,
} from "./use-register-data-grid-sync.js";
