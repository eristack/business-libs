# @eristack/epoch

## 0.1.7

### Patch Changes

- 598c6f6: Last release before the group-package migration. README now points to `@eristack/runtime/epoch`.

## 0.1.6

### Patch Changes

- 301e021: Deprecate the /backseat subpath(s); they move with the group migration.

## 0.1.5

### Patch Changes

- dde57d1: Remove `createMemoryEpochStore` from root export; import from `@eristack/epoch/testing` in tests.

## 0.1.4

### Patch Changes

- 29e2d83: 3ss: add `useEpochInvalidation` React hook with default exact TanStack Query invalidation when a scope epoch bumps.

## 0.1.3

### Patch Changes

- b793eed: Add zod subpath, stale-cache logging with onStale hook, logger adapter, and Cache-Control header helper.

## 0.1.2

### Patch Changes

- Add `./testing` export for memory epoch store.

## 0.1.1

### Patch Changes

- 294445c: Add `bumpMany(scopes)` for multi-scope cache invalidation after writes.

## 0.1.0

### Minor Changes

- 237f114: Initial release of `@eristack/epoch`: headless per-scope data-version counters, cache policy (`use-cache` / `refetch`), Drizzle store, REST/Express/Nest/client/React/Backseat adapters.

### Patch Changes

- 7847ca5: Add MIT license: root `LICENSE`, per-package `LICENSE` in publish tarball, and `"license": "MIT"` in `package.json`.

## 0.0.0

- Initial release: headless epoch counters, cache policy resolution, Drizzle + REST + Express + Nest + client + React + Backseat adapters.
