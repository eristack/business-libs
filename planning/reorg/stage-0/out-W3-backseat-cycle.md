# W3 backseat cycle

## 1. Backseat -> spine edges (file:line, runtime|type|seed|test)

Source: `FACT` — `packages/infrastructure/backseat/package.json` `peerDependencies` lists ten `@eristack/*` peers; `FACT` — `rg '@eristack/' packages/infrastructure/backseat/src`.

| Peer | Subpath used in `backseat/src` | Site | Classification |
| --- | --- | --- | --- |
| `@eristack/entity-id` | `.` (package root) | `packages/infrastructure/backseat/src/core/create-backseat.ts:6` — `import { entityIdFactory } from "@eristack/entity-id"` | `runtime` (`FACT` — default `idFactory` at `create-backseat.ts:27`) |
| `@eristack/pbac` | `/backseat` | `packages/infrastructure/backseat/src/seeds/horizon-document-spine.ts:36` — dynamic `import("@eristack/pbac/backseat")` | `seed-only` (`FACT` — sole non-comment import of this module under `src/`; exported via `src/seeds/index.ts:9–13`) |
| `@eristack/epoch` | `/backseat` | `packages/infrastructure/backseat/src/seeds/horizon-document-spine.ts:37` — dynamic `import("@eristack/epoch/backseat")` | `seed-only` |
| `@eristack/qups` | `/backseat` | `packages/infrastructure/backseat/src/seeds/horizon-document-spine.ts:38` — dynamic `import("@eristack/qups/backseat")` | `seed-only` |
| `@eristack/jwt-auth` | `/backseat` | `packages/infrastructure/backseat/src/seeds/horizon-document-spine.ts:54` — dynamic `import("@eristack/jwt-auth/backseat")` | `seed-only` (`FACT` — only when `options.jwt` is set) |
| `@eristack/abac` | *(none in `src/`)* | — | `FACT` — no match in `packages/infrastructure/backseat/src` (`rg`) |
| `@eristack/rbac` | *(none in `src/`)* | — | `FACT` — no match in `packages/infrastructure/backseat/src` |
| `@eristack/timestamp` | *(none in `src/`)* | — | `FACT` — no match in `packages/infrastructure/backseat/src` |
| `@eristack/data-grid` | *(none in `src/`)* | — | `FACT` — no match in `packages/infrastructure/backseat/src` |
| `@eristack/doc-transitions` | *(none in `src/`)* | — | `FACT` — no match in `packages/infrastructure/backseat/src` |

JSDoc-only references (not import edges): `horizon-document-spine.ts:3` (`@eristack/jwt-auth`), `:24` (`@eristack/epoch/backseat`). `FACT`.

Build externals (not `src/` but same spine modules kept out of bundle): `packages/infrastructure/backseat/tsup.config.ts:30–35` lists `@eristack/jwt-auth`, `@eristack/jwt-auth/backseat`, `@eristack/epoch/backseat`, `@eristack/pbac`, `@eristack/pbac/backseat`, `@eristack/qups/backseat`. `FACT`.

## 2. Spine -> backseat edges (file:line, value|type)

For each `@eristack/*` peer declared on `@eristack/backseat`, imports **from** `@eristack/backseat` in that package’s `src/` (`FACT` — `rg '@eristack/backseat' packages/*/*/src` scoped per package).

### `@eristack/entity-id`

No matches. `FACT` — `rg '@eristack/backseat' packages/primitive/entity-id/src`.

### `@eristack/abac`

| File:line | Import | kind |
| --- | --- | --- |
| `packages/service/abac/src/backseat/index.ts:1` | `BackseatStore` from `@eristack/backseat` | type |
| `packages/service/abac/src/backseat/index.ts:2` | `createMemoryBackseatStore` from `@eristack/backseat/testing` | value |
| `packages/service/abac/src/backseat/abac-routes.ts:1` | `requireParam` from `@eristack/backseat/adapters` | value |
| `packages/service/abac/src/backseat/abac-routes.ts:2` | `BackseatHandlerContext`, `BackseatResponse` from `@eristack/backseat` | type |
| `packages/service/abac/src/backseat/register.ts:1` | `registerMountedRoutes` from `@eristack/backseat/adapters` | value |
| `packages/service/abac/src/backseat/register.ts:2` | `Backseat` from `@eristack/backseat` | type |
| `packages/service/abac/src/backseat/store/index.ts:1` | `createIndexedDbBackseatStore` from `@eristack/backseat/store` | value |

### `@eristack/epoch`

| File:line | Import | kind |
| --- | --- | --- |
| `packages/service/epoch/src/backseat/index.ts:1` | `BackseatStore` from `@eristack/backseat` | type |
| `packages/service/epoch/src/backseat/index.ts:2` | `createMemoryBackseatStore` from `@eristack/backseat/testing` | value |
| `packages/service/epoch/src/backseat/epoch-routes.ts:1` | `joinRoutePath` from `@eristack/backseat/adapters` | value |
| `packages/service/epoch/src/backseat/register.ts:1` | `normalizeBasePath`, `registerRestLikeRoutes` from `@eristack/backseat/adapters` | value |
| `packages/service/epoch/src/backseat/register.ts:2` | `Backseat` from `@eristack/backseat` | type |
| `packages/service/epoch/src/backseat/store/index.ts:1` | `createIndexedDbBackseatStore` from `@eristack/backseat/store` | value |
| `packages/service/epoch/src/backseat/epoch-store.ts:1` | `BackseatStore` from `@eristack/backseat` | type |

### `@eristack/pbac`

| File:line | Import | kind |
| --- | --- | --- |
| `packages/service/pbac/src/backseat/index.ts:1` | `BackseatStore` from `@eristack/backseat` | type |
| `packages/service/pbac/src/backseat/index.ts:2` | `createMemoryBackseatStore` from `@eristack/backseat/testing` | value |
| `packages/service/pbac/src/backseat/register.ts:1` | `registerMountedRoutes` from `@eristack/backseat/adapters` | value |
| `packages/service/pbac/src/backseat/register.ts:2` | `Backseat` from `@eristack/backseat` | type |
| `packages/service/pbac/src/backseat/pbac-routes.ts:4` | `businessPolicyDenied`, `requireParam` from `@eristack/backseat/adapters` | value |
| `packages/service/pbac/src/backseat/pbac-routes.ts:5` | `BackseatHandlerContext`, `BackseatResponse` from `@eristack/backseat` | type |
| `packages/service/pbac/src/backseat/store/index.ts:1` | `createIndexedDbBackseatStore` from `@eristack/backseat/store` | value |

### `@eristack/rbac`

| File:line | Import | kind |
| --- | --- | --- |
| `packages/service/rbac/src/backseat/index.ts:1` | `BackseatStore` from `@eristack/backseat` | type |
| `packages/service/rbac/src/backseat/index.ts:2` | `createMemoryBackseatStore` from `@eristack/backseat/testing` | value |
| `packages/service/rbac/src/backseat/rbac-routes.ts:1` | `validationError` from `@eristack/backseat/adapters` | value |
| `packages/service/rbac/src/backseat/rbac-routes.ts:2` | `BackseatHandlerContext`, `BackseatResponse` from `@eristack/backseat` | type |
| `packages/service/rbac/src/backseat/register.ts:1` | `registerMountedRoutes` from `@eristack/backseat/adapters` | value |
| `packages/service/rbac/src/backseat/register.ts:2` | `Backseat` from `@eristack/backseat` | type |
| `packages/service/rbac/src/backseat/rbac-store.ts:1` | `BackseatStore` from `@eristack/backseat` | type |
| `packages/service/rbac/src/backseat/store/index.ts:1` | `createIndexedDbBackseatStore` from `@eristack/backseat/store` | value |

### `@eristack/timestamp`

No matches. `FACT` — `rg '@eristack/backseat' packages/primitive/timestamp/src`.

### `@eristack/data-grid`

| File:line | Import | kind |
| --- | --- | --- |
| `packages/service/data-grid/src/backseat/index.ts:1` | `BackseatStore` from `@eristack/backseat` | type |
| `packages/service/data-grid/src/backseat/index.ts:2` | `createMemoryBackseatStore` from `@eristack/backseat/testing` | value |
| `packages/service/data-grid/src/backseat/execute.ts:1` | `BackseatDocument`, `BackseatStore` from `@eristack/backseat` | type |
| `packages/service/data-grid/src/backseat/register.ts:1` | `registerRestLikeRoutes`, `toRestLikeRequest` from `@eristack/backseat/adapters` | value |
| `packages/service/data-grid/src/backseat/register.ts:2` | `Backseat` from `@eristack/backseat` | type |
| `packages/service/data-grid/src/backseat/store/index.ts:1` | `createIndexedDbBackseatStore` from `@eristack/backseat/store` | value |

### `@eristack/doc-transitions`

No matches. `FACT` — `rg '@eristack/backseat' packages/capability/doc-transitions/src`.

### `@eristack/jwt-auth`

| File:line | Import | kind |
| --- | --- | --- |
| `packages/service/jwt-auth/src/backseat/index.ts:1` | `BackseatStore` from `@eristack/backseat` | type |
| `packages/service/jwt-auth/src/backseat/index.ts:2` | `createMemoryBackseatStore` from `@eristack/backseat/testing` | value |
| `packages/service/jwt-auth/src/backseat/jwt-routes.ts:1` | `joinRoutePath` from `@eristack/backseat/adapters` | value |
| `packages/service/jwt-auth/src/backseat/register.ts:4` | `normalizeBasePath`, `registerRestLikeRoutes` from `@eristack/backseat/adapters` | value |
| `packages/service/jwt-auth/src/backseat/register.ts:5` | `Backseat` from `@eristack/backseat` | type |
| `packages/service/jwt-auth/src/backseat/refresh-token-store.ts:1` | `asDate`, `asNullableDate` from `@eristack/backseat/adapters` | value |
| `packages/service/jwt-auth/src/backseat/refresh-token-store.ts:2` | `BackseatStore` from `@eristack/backseat` | type |
| `packages/service/jwt-auth/src/backseat/store/index.ts:1` | `createIndexedDbBackseatStore` from `@eristack/backseat/store` | value |
| `packages/service/jwt-auth/src/backseat/credential-store.ts:1` | `asDate`, `asNullableDate` from `@eristack/backseat/adapters` | value |
| `packages/service/jwt-auth/src/backseat/credential-store.ts:2` | `BackseatStore` from `@eristack/backseat` | type |

### `@eristack/qups`

| File:line | Import | kind |
| --- | --- | --- |
| `packages/capability/qups/src/backseat/index.ts:1` | `BackseatStore` from `@eristack/backseat` | type |
| `packages/capability/qups/src/backseat/index.ts:2` | `createMemoryBackseatStore` from `@eristack/backseat/testing` | value |
| `packages/capability/qups/src/backseat/register.ts:1` | `registerMountedRoutes` from `@eristack/backseat/adapters` | value |
| `packages/capability/qups/src/backseat/register.ts:2` | `Backseat` from `@eristack/backseat` | type |
| `packages/capability/qups/src/backseat/qups-routes.ts:1` | `requireParam` from `@eristack/backseat/adapters` | value |
| `packages/capability/qups/src/backseat/qups-routes.ts:2` | `BackseatHandlerContext`, `BackseatResponse` from `@eristack/backseat` | type |
| `packages/capability/qups/src/backseat/stores.ts:1` | `asDate` from `@eristack/backseat/adapters` | value |
| `packages/capability/qups/src/backseat/stores.ts:2` | `BackseatStore` from `@eristack/backseat` | type |
| `packages/capability/qups/src/backseat/store/index.ts:1` | `createIndexedDbBackseatStore` from `@eristack/backseat/store` | value |

`FACT` — each listed spine package declares `@eristack/backseat` as a peer (example: `packages/service/pbac/package.json` `peerDependencies` / `packages/service/epoch/package.json`, etc.).

## 3. Verdict per edge

Verdict vocabulary: `runtime`, `type-only`, `seed-only`, `test-only`.

### Backseat → spine (code imports)

| Edge | Verdict |
| --- | --- |
| `create-backseat.ts:6` → `@eristack/entity-id` | `runtime` |
| `horizon-document-spine.ts:36` → `@eristack/pbac/backseat` | `seed-only` |
| `horizon-document-spine.ts:37` → `@eristack/epoch/backseat` | `seed-only` |
| `horizon-document-spine.ts:38` → `@eristack/qups/backseat` | `seed-only` |
| `horizon-document-spine.ts:54` → `@eristack/jwt-auth/backseat` | `seed-only` |

### Spine → backseat (by import kind; all under each package’s `src/backseat/` unless noted)

| Edge group | Verdict |
| --- | --- |
| Every `import type { … } from "@eristack/backseat"` in §2 | `type-only` |
| Every value import from `@eristack/backseat/adapters`, `@eristack/backseat/store`, and route `register*` usage in §2 | `runtime` (`INFERENCE` — executed when an app calls `register*Backseat` at runtime) |
| `createMemoryBackseatStore` from `@eristack/backseat/testing` in `*/backseat/index.ts:2` (abac, epoch, pbac, rbac, data-grid, jwt-auth, qups) | `runtime` (`FACT` — exported helper `createBackseat*Context` uses it as default store at `packages/service/pbac/src/backseat/index.ts:10`) |

### Closed cycle (spine packages backseat imports dynamically)

| Direction | Verdict summary |
| --- | --- |
| `@eristack/backseat/seeds` → `pbac|epoch|qups|jwt-auth` `/backseat` | `seed-only` on backseat side |
| Same four packages’ `/backseat` → `@eristack/backseat` (+ `/adapters`, `/store`, `/testing`) | `runtime` for values, `type-only` for types (`FACT` — §2) |

Peers declared on backseat with **no** backseat→peer import in `src/` (abac, rbac, timestamp, data-grid, doc-transitions): `INFERENCE` — cycle is manifest/peer-meta and consumer wiring, not an import edge in `@eristack/backseat` core or seeds beyond the four above.

## 4. What the current stub workaround covers and misses

1. `FACT` — `packages/infrastructure/backseat/tsconfig.json` maps `@eristack/pbac/backseat`, `epoch/backseat`, `qups/backseat`, and `jwt-auth/backseat` to four files under `peer-stubs/*.d.ts`, so `tsc --noEmit` in `@eristack/backseat` resolves those specifiers without installing spine packages.
2. `FACT` — each stub declares only `register*Backseat(api: unknown, options: …)` with `unknown`/`void` types (`peer-stubs/pbac-backseat.d.ts`, etc.), enough to typecheck `horizon-document-spine.ts` dynamic imports.
3. `FACT` — `tsup.config.ts` marks the same spine modules `external`, so the built `./seeds` bundle does not bundle spine code; consumers must provide peers at runtime.
4. `INFERENCE` — stubs do not validate real option shapes (`pbac`, `jwtAuth`, return type of `registerEpochBackseat`), so incorrect app wiring can pass typecheck in backseat and fail only in the app or at runtime.
5. `INFERENCE` — stubs cover only the four `/backseat` seed imports; they do not help if backseat `src/` gained static imports of other optional peers (abac, rbac, data-grid, etc.), and they do not typecheck spine packages’ own imports from `@eristack/backseat` when spine is typechecked in isolation without backseat installed.

## 5. Files that would change under "invert"

`FACT` — directive option 1 (`planning/reorg/directive.md` §4.4) means backseat stops importing spine `/backseat`; seed composition moves out of backseat.

Plain list under `packages/infrastructure/backseat/src` that would have to **move or change** if backseat stopped importing **any** spine package (`pbac`, `epoch`, `qups`, `jwt-auth` `/backseat`):

- `packages/infrastructure/backseat/src/seeds/horizon-document-spine.ts`
- `packages/infrastructure/backseat/src/seeds/index.ts`

`FACT` — no other file under `packages/infrastructure/backseat/src` imports `@eristack/pbac|epoch|qups|jwt-auth` (`rg` on `src/seeds` and full `src`).

## 6. Counts

`FACT` — `rg '"./backseat"' packages/**/package.json` → **14** packages export a `./backseat` subpath:

`@eristack/abac`, `@eristack/data-grid`, `@eristack/doc-number`, `@eristack/epoch`, `@eristack/file-manager`, `@eristack/financial-ledger`, `@eristack/hash-chained-ledger`, `@eristack/jwt-auth`, `@eristack/pbac`, `@eristack/payment-manager`, `@eristack/qups`, `@eristack/rbac`, `@eristack/stock-movement`, `@eristack/valuations`.

`FACT` — `rg '"./backseat/store"' packages/**/package.json` → **14** packages export `./backseat/store` (same set as above).

`FACT` — **14** packages have both `./backseat` and `./backseat/store`.

`FACT` — of those 14, **4** are the spine modules that `horizon-document-spine.ts` dynamically imports (`pbac`, `epoch`, `qups`, `jwt-auth`); the other **10** have backseat adapters but are not imported from `@eristack/backseat` `src/`.

## Blockers

(none)