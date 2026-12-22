import { fromSearch } from "../core/parse.js";
import { toSearch, type DataGridSearch } from "../core/serialize.js";
import type {
  DataGridQuery,
  DataGridQueryInput,
  DataGridSchema,
} from "../core/types.js";

const GRID_SEARCH_KEYS = [
  "mode",
  "q",
  "filters",
  "sorts",
  "page",
  "pageSize",
  "pageMode",
  "cursor",
  "limit",
] as const;

export function hasGridSearchState(search: Record<string, unknown>): boolean {
  return GRID_SEARCH_KEYS.some((key) => {
    const value = search[key];
    return value != null && value !== "";
  });
}

/**
 * Normalize list/register query params for router `validateSearch`.
 * Empty URLs stay empty so opening a register does not rewrite location
 * (that rewrite runs during router commit and trips React's setState warning).
 */
export function validateRegisterRouteSearch(
  search: Record<string, unknown>,
  schema: DataGridSchema,
): DataGridSearch {
  if (!hasGridSearchState(search)) {
    return { ...search } as DataGridSearch;
  }
  return {
    ...search,
    ...toSearch(fromSearch(search, schema)),
  } as DataGridSearch;
}

export function registerRouteSearchKey(
  search: Record<string, unknown>,
  schema: DataGridSchema,
): string {
  return JSON.stringify(validateRegisterRouteSearch(search, schema));
}

/** Boot query: URL wins once it carries grid keys; otherwise `defaultQuery`. */
export function bootGridQueryFromRouteSearch(input: {
  routeSearch: Record<string, unknown>;
  schema: DataGridSchema;
  defaultQuery?: DataGridQueryInput;
}): DataGridQuery | DataGridQueryInput {
  const fromUrl = fromSearch(input.routeSearch, input.schema);
  if (!input.defaultQuery) return fromUrl;
  const hasGridState =
    input.routeSearch.q != null ||
    input.routeSearch.filters != null ||
    input.routeSearch.page != null ||
    input.routeSearch.sorts != null ||
    input.routeSearch.mode != null;
  if (!hasGridState) return input.defaultQuery;
  return fromUrl;
}

export function serializeCommittedGridSearch(
  query: DataGridQuery,
): Record<string, unknown> {
  return { ...toSearch(query) };
}

export function gridSearchAlreadySynced(
  locationSearch: Record<string, unknown>,
  patch: Record<string, unknown>,
): boolean {
  return Object.entries(patch).every(
    ([key, value]) =>
      JSON.stringify(locationSearch[key]) === JSON.stringify(value),
  );
}
