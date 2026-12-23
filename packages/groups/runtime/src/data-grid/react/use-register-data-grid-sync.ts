"use client";

import { useMemo } from "react";
import type { QueryKey } from "@tanstack/react-query";
import type { DataGridClient } from "../client/index.js";
import { createDataGrid } from "../core/create-data-grid.js";
import type {
  DataGridQueryInput,
  DataGridSchema,
  PageInfo,
} from "../core/types.js";
import { useDataGridController } from "./controller.js";
import {
  useDataGridList,
  type UseDataGridListResult,
} from "./use-data-grid-list.js";
import { useRouteSearchGridBoot } from "./use-route-grid-boot.js";
import { useSyncGridQueryToUrl } from "./use-sync-grid-query-to-url.js";
import type { DataGridRouterAdapter } from "./router-adapter.js";

export type UseRegisterDataGridSyncOptions<T> = {
  schema: DataGridSchema;
  client: DataGridClient<T>;
  scope: QueryKey;
  routeSearch: Record<string, unknown>;
  router: DataGridRouterAdapter;
  defaultQuery?: DataGridQueryInput;
  /** Default true. Set false when another hook owns URL search. */
  syncSearchToUrl?: boolean;
};

/**
 * Register list: boot grid from URL search, write committed query back to URL.
 * Pair with `validateRegisterRouteSearch` on the route. Epoch invalidation stays
 * in the app (`@eristack/runtime/epoch/react`).
 */
export function useRegisterDataGridSync<T>(
  options: UseRegisterDataGridSyncOptions<T>,
): UseDataGridListResult<T> {
  const { initialQuery, markSelfNavigate } = useRouteSearchGridBoot({
    routeSearch: options.routeSearch,
    schema: options.schema,
    defaultQuery: options.defaultQuery,
  });

  const controller = useDataGridController({
    schema: options.schema,
    initialQuery,
  });
  const grid = useDataGridList({
    schema: options.schema,
    client: options.client,
    controller,
    scope: options.scope,
  });

  useSyncGridQueryToUrl(
    grid.query,
    grid.queryString,
    markSelfNavigate,
    options.router,
    options.syncSearchToUrl !== false,
  );

  return grid;
}

/**
 * In-memory register: same URL persistence as server-backed registers.
 */
export function useLocalRegisterDataGridSync<T>(options: {
  schema: DataGridSchema;
  rows: T[] | undefined;
  isLoading: boolean;
  routeSearch: Record<string, unknown>;
  router: DataGridRouterAdapter;
  defaultQuery?: DataGridQueryInput;
}) {
  const { initialQuery, markSelfNavigate } = useRouteSearchGridBoot({
    routeSearch: options.routeSearch,
    schema: options.schema,
    defaultQuery: options.defaultQuery,
  });
  const controller = useDataGridController({
    schema: options.schema,
    initialQuery,
  });
  const engine = useMemo(() => createDataGrid(options.schema), [options.schema]);
  const result = useMemo(
    () => engine.applyInMemory(options.rows ?? [], controller.query),
    [controller.query, engine, options.rows],
  );

  useSyncGridQueryToUrl(
    controller.query,
    controller.queryString,
    markSelfNavigate,
    options.router,
  );

  return {
    ...controller,
    items: result?.items ?? [],
    pageInfo: (result?.pageInfo ?? null) as PageInfo | null,
    isLoading: options.isLoading,
    error: null,
  };
}
