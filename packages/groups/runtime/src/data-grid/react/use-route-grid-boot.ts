"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { DataGridQueryInput, DataGridSchema } from "../core/types.js";
import {
  bootGridQueryFromRouteSearch,
  registerRouteSearchKey,
} from "./register-route-search.js";

export function useRouteSearchGridBoot(input: {
  routeSearch: Record<string, unknown>;
  schema: DataGridSchema;
  defaultQuery?: DataGridQueryInput;
}) {
  const routeSearchKey = registerRouteSearchKey(input.routeSearch, input.schema);
  const [bootKey, setBootKey] = useState(0);
  const routeKeyRef = useRef(routeSearchKey);
  const selfNavigateRef = useRef(false);

  useLayoutEffect(() => {
    if (routeKeyRef.current === routeSearchKey) return;
    if (selfNavigateRef.current) {
      selfNavigateRef.current = false;
      routeKeyRef.current = routeSearchKey;
      return;
    }
    routeKeyRef.current = routeSearchKey;
    setBootKey((value) => value + 1);
  }, [routeSearchKey]);

  const initialQuery = useMemo(() => {
    void bootKey;
    return bootGridQueryFromRouteSearch({
      routeSearch: input.routeSearch,
      schema: input.schema,
      defaultQuery: input.defaultQuery,
    });
  }, [bootKey, input.defaultQuery, input.routeSearch, input.schema]);

  const markSelfNavigate = useCallback(() => {
    selfNavigateRef.current = true;
  }, []);

  return { initialQuery, markSelfNavigate };
}
