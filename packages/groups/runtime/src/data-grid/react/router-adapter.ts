/**
 * Router seam for register URL sync. Apps pass `{ search, navigate }` from
 * TanStack Router, React Router, or a test double — this package does not
 * import a router.
 */
export type DataGridNavigateOptions = {
  search:
    | Record<string, unknown>
    | ((prev: Record<string, unknown>) => Record<string, unknown>);
  replace?: boolean;
};

export type DataGridRouterAdapter = {
  search: Record<string, unknown>;
  navigate: (options: DataGridNavigateOptions) => unknown;
};
