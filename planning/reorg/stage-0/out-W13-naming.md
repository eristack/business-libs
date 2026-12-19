# W13 output — naming collisions and backseat root split

**FACT:** Inputs read: `out-W6a-exports.md`, `out-W6b-exports.md`, `out-W7-mapping.yaml`; backseat root re-exports traced in `packages/infrastructure/backseat/src/index.ts` and defining modules under `packages/infrastructure/backseat/src/**`; UI `package.json` `exports` / `sideEffects` read via `node` in worker session.

## 1. New second-segment subpath names per group

**FACT:** Second segment = first path component after `@eristack/<group>/` for consolidated groups, or after `@eristack/` for unchanged top-level packages (per `out-W7-mapping.yaml`).

### `@eristack/primitives` (18 domain segments)

`address`, `business-calendar`, `checksum`, `contact`, `currency-pair`, `dimension`, `email-address`, `entity-id`, `fiscal-calendar`, `fraction`, `geo`, `money`, `payment-instrument`, `percent`, `person`, `phone`, `timestamp`, `uom`

**INFERENCE (flags):** Four-segment specifiers `@eristack/primitives/money/react/fields` and `@eristack/primitives/timestamp/react/fields` exceed three segments (`out-W7-mapping.yaml`).

### `@eristack/business` (10)

`doc-number`, `doc-transitions`, `financial-ledger`, `hash-chained-ledger`, `opinion`, `qups`, `rounding-policy`, `stock-movement`, `tax`, `valuations`

**INFERENCE (flags):** Sixteen mapping rows use four segments `…/<domain>/backseat/store` (`out-W7-mapping.yaml`).

### `@eristack/access` (6)

`abac`, `api-key`, `jwt-auth`, `oauth`, `pbac`, `rbac`

**INFERENCE (flags):** Four rows at `…/<domain>/backseat/store` (four segments).

### `@eristack/runtime` (10)

`data-grid`, `epoch`, `health`, `idempotency`, `logger`, `outbox`, `rate-limit`, `rest`, `store`, `vercel-adapters`

**INFERENCE (flags):**

- `store` vs `rest` under the same group name both describe “how a service runs” but point at unrelated surfaces (document-store port vs HTTP route table). Easy to mis-import when skimming `@eristack/runtime/*`.
- `store` is both a **domain** second segment (`@eristack/runtime/store`, planner-assigned from backseat ports) and a familiar **adapter** third segment elsewhere (`@eristack/backseat/store`, `*/backseat/store`).
- `rest` was a former standalone package name and remains a common adapter subpath on many domains (`*/rest`).

### `@eristack/comms` (2)

`comms`, `email-template`

**INFERENCE (flags):** `@eristack/comms/comms` repeats the responsibility/package name as the domain segment (`out-W7-mapping.yaml` rows for old `@eristack/comms` → `new` `@eristack/comms/comms`).

### `@eristack/payments` (1)

`payment-manager`

### `@eristack/files` (3)

`file-manager`, `pdf-render`, `spreadsheet-render`

**INFERENCE (flags):** `file-manager/backseat/store` is four segments.

### `@eristack/ui` (12)

`command-palette`, `design-system`, `doc-shell`, `feedback`, `filter-builder`, `form-ui`, `line-grid`, `list-shell`, `master-detail`, `multitab`, `policy-ui`, `spreadsheet-operator`

**INFERENCE (flags):** `@eristack/ui/multitab/react/tanstack` is four segments.

### `@eristack/drizzle` (2 domain segments + root)

`(root)`, `kit-helpers`, `schema` — **FACT:** `@eristack/drizzle` root unchanged; `drizzle-kit-helpers` → `kit-helpers`.

### Registries unchanged (3 short names × subpaths)

`id-wilayah`, `iso-3166`, `unlocode` — second segments on those packages include `(root)`, `bundled` (id-wilayah only), `zod`.

### `backseat` standalone (5 second segments on mapped subpaths)

`react`, `seeds`, `store`, `testing`, `workshop` — **FACT:** root `@eristack/backseat` split deferred (`PLANNER-SPLIT` in `out-W7-mapping.yaml`).

**INFERENCE (flags):** `store` here is the IndexedDB implementation subpath (part B), distinct from `@eristack/runtime/store` (part A ports).

### Standalone unchanged (2)

`ai-knowledge`, `ai-ticket-generator`, `local-monorepo-versioning` — second segment `(root)`; `local-monorepo-versioning` also `node`.

### Paths with more than three segments (all groups)

**FACT:** 17 `new` specifiers in `out-W7-mapping.yaml` have more than three path segments after `@eristack/` (includes 14 `*/backseat/store`, `primitives/money/react/fields`, `primitives/timestamp/react/fields`, `ui/multitab/react/tanstack`, and the non-path `PLANNER-SPLIT` root note).

## 2. Exported-name duplicates across packages (same group)

**FACT:** Built by joining export name lists in `out-W6a-exports.md` + `out-W6b-exports.md` with group membership from `out-W7-mapping.yaml` (70 packages). Counts only names exported from **different** former packages within the same target group (not duplicates across subpaths of one package).

| Export name | Packages (former short names) | Group |
| --- | --- | --- |
| `ChainTamperedError` | financial-ledger, hash-chained-ledger, stock-movement, valuations | business |
| `createBackseatLedgerStore` | financial-ledger, hash-chained-ledger, stock-movement, valuations | business |
| `createDrizzleLedgerStore` | financial-ledger, hash-chained-ledger, stock-movement, valuations | business |
| `createHashChainedLedger` | financial-ledger, hash-chained-ledger, stock-movement, valuations | business |
| `createHashChainedLedgerTables` | financial-ledger, hash-chained-ledger, stock-movement, valuations | business |
| `createMemoryLedgerStore` | financial-ledger, hash-chained-ledger, stock-movement | business |
| `DrizzleDialect` | doc-number, financial-ledger, hash-chained-ledger, qups, stock-movement, valuations | business |
| `DrizzleLikeDb` | doc-number, qups | business |
| `HashChainedLedgerTables` | financial-ledger, hash-chained-ledger, stock-movement, valuations | business |
| `MissingDependencyError` | doc-number, qups | business |
| `DrizzleDialect` | jwt-auth, oauth, rbac | access |
| `RestRequest` | jwt-auth, oauth | access |
| `RestResponse` | jwt-auth, oauth | access |
| `toRestRequest` | jwt-auth, oauth | access |
| `addWallDays` | business-calendar, timestamp | primitives |
| `DrizzleDialect` | entity-id, money, timestamp | primitives |
| `Percent` | money, percent | primitives |
| `DrizzleDialect` | data-grid, epoch, idempotency, outbox | runtime |
| `RestErrorBody` | data-grid, epoch | runtime |
| `RestRequest` | data-grid, epoch | runtime |
| `toRestRequest` | data-grid, epoch | runtime |

**FACT:** 21 duplicate export names across packages within a group (table above).

**INFERENCE:** Any future group-level barrel re-exporting all domains would need aliases or narrowed exports for these 21 names (ledger/hash-chain helpers and shared adapter wire types dominate).

## 3. Backseat root `.` export split (56 names)

**FACT:** Name list and count (56) from `out-W6a-exports.md` § `@eristack/backseat` row for subpath `.` / `src/index.ts`.

**INFERENCE:** Class **A** = errors, conflict JSON contract, store/port/document shapes, list-filter helpers used with the store. Class **B** = in-browser engine (`createBackseat`), HTTP routing/registration, handler/request surface, route snapshots, CRUD route wiring. Definitions per `directive.md` §4.4 and source layout under `packages/infrastructure/backseat/src/`.

### Summary counts

| Class | Count |
| --- | ---: |
| A | 24 |
| B | 30 |
| UNSURE | 2 |
| **Total** | **56** |

### Classification table

| Export name | A / B / UNSURE | Definition file (repo-relative) |
| --- | --- | --- |
| `BACKSEAT_PACKAGE` | UNSURE | `packages/infrastructure/backseat/src/index.ts` — deprecated package-id constant; not clearly store contract or engine |
| `Backseat` | B | `packages/infrastructure/backseat/src/core/types.ts` |
| `BackseatActionContext` | B | `packages/infrastructure/backseat/src/core/types.ts` |
| `BackseatActionHandler` | B | `packages/infrastructure/backseat/src/core/types.ts` |
| `BackseatCollectionFilter` | A | `packages/infrastructure/backseat/src/core/types.ts` |
| `BackseatCollectionOptions` | A | `packages/infrastructure/backseat/src/core/types.ts` |
| `BackseatConflictError` | A | `packages/infrastructure/backseat/src/core/errors.ts` |
| `BackseatDocument` | A | `packages/infrastructure/backseat/src/core/types.ts` |
| `BackseatError` | A | `packages/infrastructure/backseat/src/core/errors.ts` |
| `BackseatErrorBody` | A | `packages/infrastructure/backseat/src/core/types.ts` |
| `BackseatErrorCodes` | A | `packages/infrastructure/backseat/src/core/json-error.ts` |
| `BackseatHandler` | B | `packages/infrastructure/backseat/src/core/types.ts` |
| `BackseatHandlerContext` | B | `packages/infrastructure/backseat/src/core/context.ts` |
| `BackseatNotFoundError` | A | `packages/infrastructure/backseat/src/core/errors.ts` |
| `BackseatRequest` | B | `packages/infrastructure/backseat/src/core/types.ts` |
| `BackseatResponse` | B | `packages/infrastructure/backseat/src/core/types.ts` |
| `BackseatRouter` | B | `packages/infrastructure/backseat/src/core/router.ts` |
| `BackseatSeedSource` | B | `packages/infrastructure/backseat/src/core/types.ts` |
| `BackseatSnapshot` | UNSURE | `packages/infrastructure/backseat/src/core/types.ts` — store export/import shape and engine seed payload |
| `BackseatStore` | A | `packages/infrastructure/backseat/src/core/types.ts` |
| `BackseatValidationError` | A | `packages/infrastructure/backseat/src/core/errors.ts` |
| `BackseatVersionConflictError` | A | `packages/infrastructure/backseat/src/core/errors.ts` |
| `CollectionDocumentStore` | A | `packages/infrastructure/backseat/src/ports/document-store.ts` |
| `CreateBackseatOptions` | B | `packages/infrastructure/backseat/src/core/types.ts` |
| `CrudHandlers` | B | `packages/infrastructure/backseat/src/core/types.ts` |
| `DocumentStore` | A | `packages/infrastructure/backseat/src/ports/document-store.ts` |
| `DocumentTransactionalStore` | A | `packages/infrastructure/backseat/src/ports/document-store.ts` |
| `HttpMethod` | B | `packages/infrastructure/backseat/src/core/types.ts` |
| `JsonErrorBody` | A | `packages/infrastructure/backseat/src/core/json-error.ts` |
| `JsonErrorInput` | A | `packages/infrastructure/backseat/src/core/json-error.ts` |
| `RegisteredActionMeta` | B | `packages/infrastructure/backseat/src/core/routes-meta.ts` |
| `RegisteredRouteMeta` | B | `packages/infrastructure/backseat/src/core/routes-meta.ts` |
| `RouteDefinition` | B | `packages/infrastructure/backseat/src/core/types.ts` |
| `RouteDiffEntry` | B | `packages/infrastructure/backseat/src/core/routes-meta.ts` |
| `RouteDiffKind` | B | `packages/infrastructure/backseat/src/core/routes-meta.ts` |
| `RoutesSnapshot` | B | `packages/infrastructure/backseat/src/core/routes-meta.ts` |
| `TransactionalStore` | A | `packages/infrastructure/backseat/src/core/types.ts` |
| `applyCollectionFilter` | A | `packages/infrastructure/backseat/src/core/filter.ts` |
| `asCollectionDocumentStore` | A | `packages/infrastructure/backseat/src/ports/document-store.ts` |
| `buildRoutesSnapshot` | B | `packages/infrastructure/backseat/src/core/routes-meta.ts` |
| `createBackseat` | B | `packages/infrastructure/backseat/src/core/create-backseat.ts` |
| `createCrudHandlers` | B | `packages/infrastructure/backseat/src/core/handlers/crud.ts` |
| `createCrudRouteHandlers` | B | `packages/infrastructure/backseat/src/core/handlers/crud.ts` |
| `createHandlerContext` | B | `packages/infrastructure/backseat/src/core/context.ts` |
| `diffRoutesSnapshots` | B | `packages/infrastructure/backseat/src/core/routes-meta.ts` |
| `formatRoutesSnapshot` | B | `packages/infrastructure/backseat/src/core/routes-meta.ts` |
| `joinApiPath` | B | `packages/infrastructure/backseat/src/core/routes-meta.ts` |
| `jsonError` | A | `packages/infrastructure/backseat/src/core/json-error.ts` |
| `listRoutesMeta` | B | `packages/infrastructure/backseat/src/core/routes-meta.ts` |
| `normalizeApiPath` | B | `packages/infrastructure/backseat/src/core/router.ts` |
| `parseJsonBody` | B | `packages/infrastructure/backseat/src/core/context.ts` |
| `parseListFilter` | A | `packages/infrastructure/backseat/src/core/filter.ts` |
| `queryParam` | B | `packages/infrastructure/backseat/src/core/context.ts` |
| `queryParams` | B | `packages/infrastructure/backseat/src/core/context.ts` |
| `toBackseatErrorResponse` | A | `packages/infrastructure/backseat/src/core/errors.ts` |
| `versionConflict` | A | `packages/infrastructure/backseat/src/core/json-error.ts` |

## 4. UI group — CSS side effects

**FACT:** Only one `.css` file exists under `packages/ui/**`: `packages/ui/design-system/src/tokens.css` (glob search in worker session).

**FACT:** No `sideEffects` field in any of the 12 UI packages’ `package.json` files (undefined → bundler default).

| UI package (former name) | CSS side-effect files | How shipped |
| --- | --- | --- |
| `@eristack/command-palette` | None in package | No CSS `exports`; components use `erista-command-palette*` class strings in TSX only (`packages/ui/command-palette/src/**`) |
| `@eristack/design-system` | `tokens.css` (`--erista-*` variables) | **FACT:** `package.json` `exports["./tokens.css"]` → `./src/tokens.css`; listed in `files` |
| `@eristack/doc-shell` | None | `erista-doc-*` hooks in TSX only |
| `@eristack/feedback` | None | JS/React only |
| `@eristack/filter-builder` | None | `erista-filter-*` hooks documented; no bundled CSS |
| `@eristack/form-ui` | None | `erista-form-field*`, `erista-searchable-select*` in TSX |
| `@eristack/line-grid` | None | `erista-line-grid` class on table in TSX |
| `@eristack/list-shell` | None | `erista-list-*`, `erista-query-banner` in TSX |
| `@eristack/master-detail` | None | `erista-master-detail*` in TSX |
| `@eristack/multitab` | None | JS/React only |
| `@eristack/policy-ui` | None | JS/React only |
| `@eristack/spreadsheet-operator` | None | `[data-spreadsheet-*]` attributes in TSX/docs; no CSS file |

**INFERENCE:** After port to `@eristack/ui/*`, preserve `@eristack/ui/design-system/tokens.css` as the sole published stylesheet; other UI domains rely on app-authored CSS targeting documented `erista-*` hooks.

## Blockers

None.