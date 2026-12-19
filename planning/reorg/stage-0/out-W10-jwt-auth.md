# W10 — jwt-auth coupling to `@eristack/data-grid`, and the `zod` peer

**FACT:** Package `@eristack/jwt-auth` at `packages/service/jwt-auth` (version `0.4.7` per `packages/service/jwt-auth/package.json`).

## 1. `@eristack/data-grid` imports in `packages/service/jwt-auth/src`

**FACT:** Six source files reference `@eristack/data-grid` (four use `from "@eristack/data-grid"`; two use inline `import("@eristack/data-grid").Type` only).

| File | Import form | Names from `@eristack/data-grid` | Reachable `exports` subpaths |
| --- | --- | --- | --- |
| `src/core/session-grid.ts` | value/type import (line 1) | `DataGridSchema` (type) | `.` — **FACT:** re-exported as `sessionDataGridSchema` from `src/index.ts` line 5 |
| `src/core/create-jwt-auth.ts` | value import (lines 2–6) | `createDataGrid`, `DataGridQueryInput` (type), `DataGridResult` (type) | `.` — **FACT:** `createJwtAuth` exported from `src/index.ts` line 1 |
| `src/core/types.ts` | inline type-only (lines 129–130) | `DataGridQueryInput`, `DataGridResult` | `.` — **FACT:** `JwtAuth` type exported from `src/index.ts` lines 17–34 |
| `src/client/create-client.ts` | value import (lines 8–13) | `createDataGrid`, `serializeQuery`, `DataGridQueryInput` (type), `DataGridResult` (type) | `./client` — **FACT:** `createJwtAuthClient` from `src/client/index.ts` line 1 |
| `src/react/hooks.ts` | value + type import (lines 7–8) | `DataGridQueryInput` (type), `createDataGrid`, `serializeQuery` | `./react` — **FACT:** hooks re-exported from `src/react/index.ts` lines 3–16 |
| `src/rest/actions.ts` | inline type-only (lines 327–328) | `PageInfo`, `DataGridQuery` | `./rest` — **FACT:** `createListSessionsAction` / `createRestActions` in `src/rest/index.ts` lines 4–10; **FACT:** `./express` via `src/express/router.ts` lines 2–5 importing `createRestActions` from `../rest/index.js`; **FACT:** `./nest` via `src/nest/controller.ts` lines 14–20; **FACT:** `./backseat` via `src/backseat/register.ts` line 6 |

**FACT:** No `from "@eristack/data-grid"` in `src/drizzle/*`, `src/testing/*`, `src/zod/*`, `src/backseat/store/*`, or other `src/` files (grep `packages/service/jwt-auth/src`).

**FACT:** `tsup.config.ts` lists `@eristack/data-grid` in `external` (line 30) for all bundle entries (`src/index.ts`, `src/client/index.ts`, `src/react/index.ts`, `src/rest/index.ts`, etc., lines 6–17).

**INFERENCE:** `./drizzle` and `./testing` subpaths do not directly import data-grid in source; consumers still need `@eristack/data-grid` as a peer today because it is declared without `optional: true` in `peerDependenciesMeta` (see §4).

---

## 2. Can data-grid be confined to one subpath?

**INFERENCE:** Not without a **breaking API change**. Today, four primary subpaths pull data-grid into the public surface:

| Subpath | Why data-grid is involved |
| --- | --- |
| `.` | `createJwtAuth().listSessions` calls `createDataGrid(sessionDataGridSchema).applyInMemory` at runtime (`src/core/create-jwt-auth.ts` lines 213–230); `JwtAuth` exposes `DataGridQueryInput` / `DataGridResult` (`src/core/types.ts` lines 127–130); root exports `sessionDataGridSchema` (`src/index.ts` line 5). |
| `./client` | `listSessions` parses query via `createDataGrid` + `serializeQuery` (`src/client/create-client.ts` lines 332–348). |
| `./react` | `useAuthSessions` uses `createDataGrid` / `serializeQuery` (`src/react/hooks.ts` lines 7–8, 43+). |
| `./rest` (+ `./express`, `./nest`, `./backseat` when sessions routes are registered) | `createListSessionsAction` types the JSON body with `PageInfo` / `DataGridQuery` and delegates to `jwtAuth.listSessions` (`src/rest/actions.ts` lines 320–365). |

**INFERENCE — minimal change to confine runtime + type coupling to a single new subpath (e.g. `./session-grid`), freeing `.`, `./client`, `./react`, and session-free `./rest` usage:**

1. **New entry** — add `src/session-grid/index.ts` + `package.json` `exports["./session-grid"]` + `tsup.config.ts` entry; move `sessionDataGridSchema` from `src/core/session-grid.ts` (or re-export from there).
2. **`src/core/types.ts`** — remove `listSessions` from `JwtAuth` (or change it to `listActiveSessions(subject): Promise<AuthSession[]>` with no data-grid types in the interface).
3. **`src/core/create-jwt-auth.ts`** — delete lines 2–6 (`@eristack/data-grid` import) and replace `listSessions` implementation (lines 213–230) with unfiltered `listActiveSessions` returning `AuthSession[]`; export grid wrapper only from `./session-grid` (e.g. `createJwtAuthSessionGrid(jwtAuth)` calling `createDataGrid(...).applyInMemory`).
4. **`src/index.ts`** — stop exporting `sessionDataGridSchema` (line 5); document import from `@eristack/jwt-auth/session-grid`.
5. **`src/client/create-client.ts`** — remove data-grid imports (lines 8–13) and either drop `listSessions` from `JwtAuthClient` or move client session listing to `./session-grid` (or accept raw query string without `parse`).
6. **`src/react/hooks.ts`** — move `useAuthSessions` / `authSessionsQueryKey` to `./session-grid` or a `./react/sessions` entry that peers data-grid.
7. **`src/rest/actions.ts`** — replace inline `import("@eristack/data-grid").PageInfo` / `DataGridQuery` (lines 327–328) with app-local or `./session-grid` response types; optionally split `createListSessionsAction` into `./session-grid/rest`.
8. **Docs / CHANGELOG / peer** — mark `@eristack/data-grid` optional in `peerDependenciesMeta` for root-only installs; require it only for `./session-grid`, `./client` (if sessions kept), `./react` (if hooks kept).

**INFERENCE:** Effort **M** (multi-subpath moves, consumer migrations, tests for session listing).

**INFERENCE:** Confining to one subpath while **keeping** `listSessions` on `.`, `./client`, and `./react` without those subpaths depending on data-grid is **not** possible—the grid parse/apply logic is inlined in those files today.

---

## 3. `zod` in jwt-auth

### Where imported and which subpaths

| File | Import | Reachable subpaths |
| --- | --- | --- |
| `src/zod/schemas.ts` line 1 | `import { z } from "zod"` | `./zod` only — **FACT:** `src/zod/index.ts` re-exports schemas; **FACT:** `tsup.config.ts` entry `src/zod/index.ts` (line 17); **FACT:** no other file under `src/` imports `zod` (grep). |

### Core runtime need

**FACT:** `dependencies` are only `@noble/hashes` and `jose` (`package.json` lines 148–151). **INFERENCE:** The package **root** (`createJwtAuth`, stores, tokens) does **not** need `zod` at runtime; `zod` is only for optional HTTP body schemas on `./zod`.

### Sibling `zod` peer comparison (service layer)

| Package | `peerDependencies.zod` | `peerDependenciesMeta.zod.optional` |
| --- | --- | --- |
| `@eristack/jwt-auth` | `^4.0.0` (`package.json` line 163) | **absent** — treated as required peer |
| `@eristack/oauth` | `^4.0.0` (`packages/service/oauth/package.json` line 135) | `true` (lines 144–146) |
| `@eristack/idempotency` | `^4.0.0` (`packages/service/idempotency/package.json` line 117) | `true` (lines 132–134) |
| `@eristack/epoch` | `^4.0.0` (`packages/service/epoch/package.json` line 171) | `true` (lines 195–197) |

**INFERENCE:** jwt-auth is **inconsistent** with oauth, idempotency, and epoch: same `^4.0.0` peer range, but jwt-auth does **not** mark `zod` optional even though usage is isolated to `./zod` (same pattern as oauth’s `./zod` subpath).

---

## 4. jwt-auth `peerDependencies` and optional flags

**FACT:** From `packages/service/jwt-auth/package.json` lines 152–189.

| peer | version range | optional (`peerDependenciesMeta`) |
| --- | --- | --- |
| `@eristack/entity-id` | `^0.1.0` | no entry — **required** |
| `@eristack/data-grid` | `^0.2.0` | no entry — **required** |
| `@nestjs/common` | `^10.0.0 \|\| ^11.0.0` | `true` |
| `@nestjs/core` | `^10.0.0 \|\| ^11.0.0` | `true` |
| `@tanstack/react-form` | `catalog:` | `true` |
| `@tanstack/react-query` | `catalog:` | `true` |
| `drizzle-orm` | `^0.39.0 \|\| … \|\| ^0.44.0` | `true` |
| `express` | `^4.0.0 \|\| ^5.0.0` | `true` |
| `react` | `^18.0.0 \|\| ^19.0.0` | `true` |
| `@eristack/backseat` | `^0.1.0` | `true` |
| `zod` | `^4.0.0` | no entry — **required** |

---

## Blockers

(none)

---

## Recommendation

**(b) Confine data-grid coupling to a dedicated subpath (e.g. `./session-grid`)** and narrow the **`@eristack/data-grid` peer** to consumers that use session grids; **effort M** for API moves and migrations. In the same pass, add **`peerDependenciesMeta.zod.optional: true`** so root/drizzle/express installs match oauth/idempotency/epoch (**effort S**, non-breaking for apps that already depend on `zod`).

Do **not** keep the status quo if the reorg goal is a minimal access-layer peer surface: **INFERENCE** requiring `@eristack/data-grid` for every `createJwtAuth` consumer is disproportionate when only session listing uses the grid.