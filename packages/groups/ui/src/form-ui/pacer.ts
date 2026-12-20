import { useDebouncedCallback } from "@tanstack/react-pacer/debouncer";
import { createElement, useCallback, useRef } from "react";
import {
  SearchableSelect,
  type SearchableSelectProps,
} from "./searchable-select.js";

export type UseDebouncedSearchOptions = {
  /** Wait before calling `onSearchChange`. `0` (default) preserves immediate callbacks. */
  debounceMs?: number;
  onSearchChange: (query: string) => void;
};

/**
 * Debounces server-side search notifications for `SearchableSelect`.
 * Import from `@eristack/ui/form-ui/pacer` — core `form-ui` has no Pacer peer.
 */
export function useDebouncedSearch({
  debounceMs = 0,
  onSearchChange,
}: UseDebouncedSearchOptions): {
  notifySearchChange: (query: string) => void;
} {
  const onSearchChangeRef = useRef(onSearchChange);
  onSearchChangeRef.current = onSearchChange;

  const debounced = useDebouncedCallback(
    (query: string) => onSearchChangeRef.current(query),
    { wait: Math.max(debounceMs, 1) },
  );

  const notifySearchChange = useCallback(
    (query: string) => {
      if (debounceMs <= 0) {
        onSearchChangeRef.current(query);
        return;
      }
      debounced(query);
    },
    [debounceMs, debounced],
  );

  return { notifySearchChange };
}

export type SearchableSelectWithDebouncedSearchProps = SearchableSelectProps & {
  debounceMs?: number;
};

/**
 * `SearchableSelect` with debounced `onSearchChange` when `debounceMs > 0`.
 */
export function SearchableSelectWithDebouncedSearch({
  debounceMs = 0,
  onSearchChange,
  ...rest
}: SearchableSelectWithDebouncedSearchProps) {
  const stableOnSearch = onSearchChange ?? (() => undefined);
  const { notifySearchChange } = useDebouncedSearch({
    debounceMs,
    onSearchChange: stableOnSearch,
  });

  return createElement(SearchableSelect, {
    ...rest,
    onSearchChange: onSearchChange ? notifySearchChange : undefined,
  });
}