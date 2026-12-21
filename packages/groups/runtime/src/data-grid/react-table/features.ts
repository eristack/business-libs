import {
  columnFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
} from "@tanstack/react-table";

/** Default v9 features for server-driven data-grid tables (manual sort/filter/page). */
export const dataGridTableFeatures = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  columnFilteringFeature,
});

export type DataGridTableFeatures = typeof dataGridTableFeatures;