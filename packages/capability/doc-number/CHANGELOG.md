# @eristack/doc-number

## 0.3.8

### Patch Changes

- 598c6f6: Last release before the group-package migration. README now points to `@eristack/business/doc-number`.

## 0.3.7

### Patch Changes

- 6c01885: Deprecate the /backseat subpath(s); they move with the group migration.

## 0.3.6

### Patch Changes

- 119bda4: Remove `createMemoryFormatStore` and `createMemorySequenceStore` from root export; use `@eristack/doc-number/testing` in tests and docs.

## 0.3.5

### Patch Changes

- b793eed: Add zod schemas, format CRUD OpenAPI fragment, Backseat format seeds, and scoped sequence docs.

## 0.3.4

### Patch Changes

- Add `./testing` export. Move `@eristack/data-grid` and `@eristack/timestamp` to peerDependencies.

## 0.3.3

### Patch Changes

- 294445c: Optional IANA `timezone` on formats for period keys and date tokens. Optional `scope` on `next()` / `peekNext()` with `{SCOPE}` pattern token and Drizzle sequence column.
- Updated dependencies [294445c]
- Updated dependencies [294445c]
  - @eristack/data-grid@0.2.3
  - @eristack/timestamp@0.1.1

## 0.3.2

### Patch Changes

- Updated dependencies [78d8154]
  - @eristack/data-grid@0.2.2

## 0.3.1

### Patch Changes

- 7847ca5: Add MIT license: root `LICENSE`, per-package `LICENSE` in publish tarball, and `"license": "MIT"` in `package.json`.
- Updated dependencies [7847ca5]
  - @eristack/data-grid@0.2.1

## 0.3.0

### Minor Changes

- 8015590: Add `./backseat` and `./backseat/store` adapters across spine packages for browser prototypes (IndexedDB persistence + registerRoute/registerAction wiring). Adds `@eristack/backseat/adapters` REST bridge utilities.

### Patch Changes

- Updated dependencies [8015590]
  - @eristack/data-grid@0.2.0

## 0.2.0

### Minor Changes

- 03ef4d7: Add `@eristack/data-grid` for schema-aware list queries (advanced filters vs search mode, multi-sort, offset/cursor pagination) with drizzle/rest/express/nest/client/react adapters.

  Filter URLs use TanStack Router–style JSON search params (`filters` / `sorts` as JSON); `toSearch` / `fromSearch` for Router `validateSearch`. Drizzle adapter includes `executeDrizzleList` / `columnsFromSource` so apps only supply the projection (see `examples/express` orders grid). React `/react` adds `useDataGridController` draft/commit + headless filter rows (commit on modal Apply / search blur — no fetch-on-type).

  **Breaking:** `jwt-auth` `listSessions` and `doc-number` `listFormats` (plus REST/client) now return `DataGridResult` (`{ items, pageInfo, query }`) and accept optional data-grid query input.

### Patch Changes

- 03ef4d7: React adapters now wrap `/client` with TanStack Query (lists/mutations) and optional TanStack Form option helpers. `/client` stays framework-agnostic (base for future Vue/Svelte). Apps own `QueryClientProvider`.
- Updated dependencies [03ef4d7]
- Updated dependencies [03ef4d7]
  - @eristack/data-grid@0.1.0

## 0.1.0

### Minor Changes

- 6f7bfa7: Add `@eristack/doc-number`: token-pattern document numbers with optional format/sequence stores (memory + Drizzle), custom incrementers, and headless REST / Express / Nest / client / React adapters for format configuration.
