"use client";

import { useEffect, useRef } from "react";
import type { DataGridQuery } from "../core/types.js";
import {
  gridSearchAlreadySynced,
  serializeCommittedGridSearch,
} from "./register-route-search.js";
import type { DataGridRouterAdapter } from "./router-adapter.js";

/**
 * Mirror the **committed** data-grid query to the URL.
 * Draft search/filter UI stays in `useDataGridController` until Search / Apply;
 * sort, page, and page size commits update `query` immediately and are safe to sync here.
 *
 * An empty URL stays empty on first mount: the committed key starts equal to
 * `queryString`, so opening a register does not rewrite location.
 */
export function useSyncGridQueryToUrl(
  query: DataGridQuery,
  queryString: string,
  markSelfNavigate: () => void,
  router: DataGridRouterAdapter,
  enabled = true,
) {
  const committedKeyRef = useRef(queryString);

  useEffect(() => {
    if (!enabled) return;
    if (queryString === committedKeyRef.current) return;
    committedKeyRef.current = queryString;
    const patch = serializeCommittedGridSearch(query);
    if (gridSearchAlreadySynced(router.search, patch)) return;
    markSelfNavigate();
    void router.navigate({
      search: (prev: Record<string, unknown>) => ({ ...prev, ...patch }),
      replace: true,
    });
  }, [enabled, markSelfNavigate, query, queryString, router]);
}
