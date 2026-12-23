# @eristack/backseat

## 0.1.15

### Patch Changes

- 9136dca: `registerJwtAuthBackseat` no longer registers `jwt-auth.issue` unless `enableIssue: true`. That route signs tokens for any subject. Enabling it requires `authorizeIssue`; a false hook returns 403. `paths.issue` still renames the route when it is enabled.

## 0.1.14

### Patch Changes

- 1d374b9: TanStack DB collections (`@eristack/backseat/db`), engine change subscriptions, query-backed adapter, React live-query helpers, and TanStack Devtools plugin. Classic TanStack Query hooks remain available.
- 84dfc4f: Peer range accepts Drizzle ORM 0.45 (verified against the monorepo dev version).

## 0.1.13

### Patch Changes

- 7e47e9c: Move domain backseat adapters to `@eristack/backseat/modules/<member>` exports (9 of 10 Pending 4b adapters).
- b18633d: Remove the deprecated `adapters`, `client`, `drizzle`, `express`, `nest` and `ports` subpaths and the part-A root re-exports; use `@eristack/runtime/store[/...]`.
- 8c7a726: Add the doc-number adapter at `@eristack/backseat/modules/doc-number` (and `/store`).
- 0939c91: Consume the store contract from `@eristack/runtime/store`; `@eristack/runtime` is now a required peer and the old subpaths are deprecated re-exports.

## 0.1.12

### Patch Changes

- 0780f9c: Deprecate the store/contract root exports (errors, conflict JSON, store ports, list-filter helpers); they move to `@eristack/runtime/store` with the group migration.
- 9b5f3a3: Remove unused optional peers (abac, rbac, timestamp, data-grid, doc-transitions) that are not imported in source.

## 0.1.11

### Patch Changes

- 9edfcc5: Remove `createMemoryBackseatStore` from root export; use `@eristack/backseat/testing` in tests, seeds, and spine `./backseat` adapters.

## 0.1.10

### Patch Changes

- 759dc09: 3ss: createErrorCatalog for HTTP/client disposition; patchDocumentWithExpectedVersion on @eristack/backseat/client.

## 0.1.9

### Patch Changes

- 2e31f73: ERP demo: idempotent `POST /purchase-orders` keyed by body `idempotencyKey`.

## 0.1.8

### Patch Changes

- 4ef9e8c: Add `@eristack/backseat/drizzle` (`createDrizzleBackseatStore` with staged sqlite `atomic()`) and `@eristack/backseat/workshop` (`bootWorkshopServer`).
- 35b630f: Add `@eristack/backseat/testing` mirror helpers, `pnpm backseat:routes:check`, `@eristack/backseat/express` + `/nest` `createMapDomainError`, `/ports` document store types, and `/client` `createWorkshopClient`.

## 0.1.7

### Patch Changes

- Add registerHorizonDocumentSpine on ./seeds (dynamic imports, no workspace devDeps — avoids turbo build cycle), optional spine peerDependencies, and Horizon A bootstrap docs.

## 0.1.6

### Patch Changes

- b793eed: Add testing subpath for memory store and diffRoutesSnapshots for Horizon route migration.

## 0.1.5

### Patch Changes

- 61b28d1: Add checked-in Horizon A seed pack (`loadHorizonASeedV1` from horizon-a-v1.json).
- c2ee619: Backseat M3 demo flows: `createErpDemoBackseat()` wires ERP seed + PO submit/approve controllers; draft PO in seed for list → edit → status-action tests.

## 0.1.4

### Patch Changes

- Export `register-helpers` from `./adapters` (`normalizeBasePath`, `validationError`, `registerMountedRoutes`, `jsonError` re-exports).

## 0.1.3

### Patch Changes

- 294445c: Add `store.atomic()` for multi-collection document writes. Add `listRoutes()`, `routesSnapshot()`, and Devtools Routes export for Horizon B derivation. Add `jsonError()`, `versionConflict()`, and `BackseatVersionConflictError` for standard error envelopes.

## 0.1.2

### Patch Changes

- 7847ca5: Add MIT license: root `LICENSE`, per-package `LICENSE` in publish tarball, and `"license": "MIT"` in `package.json`.

## 0.1.1

### Patch Changes

- a9f6903: Publish `./adapters` export (`registerRestLikeRoutes`, `asDate`, `asNullableDate`, `toRestLikeRequest`) required by spine `./backseat` packages. Fixes Vite `Missing "./adapters" specifier` on `@eristack/backseat@0.1.0`.

## 0.1.0

### Minor Changes

- 8015590: Add `./backseat` and `./backseat/store` adapters across spine packages for browser prototypes (IndexedDB persistence + registerRoute/registerAction wiring). Adds `@eristack/backseat/adapters` REST bridge utilities.

## 0.1.0

### Minor Changes

- 696954f: Add seven-layer taxonomy (infrastructure, ui, features), scaffold `@eristack/backseat` and `@eristack/multitab`, site roadmap pages, and sync ai-knowledge catalog to 16 sibling packages.
