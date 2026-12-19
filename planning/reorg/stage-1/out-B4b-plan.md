# B4b Phase 1 plan — backseat adapter moves

**FACT:** Work order `planning/reorg/stage-1/B4b-backseat-move.md`; inputs read: `planning/reorg/README.md`, `CONTRIBUTING.md`, `AGENTS.md`, `planning/reorg/directive.md` D12–D14, `group-recipe.md`, all `out-G-*.md` Pending 4b sections, `planning/reorg/stage-0/out-W13-naming.md`, `planning/reorg/mapping.yaml`.

## Runtime `store/*` shims (FACT)

`packages/groups/runtime/src/store/index.ts` → `export * from "@eristack/backseat/ports"`. Subpaths `./store/adapters`, `./store/client`, `./store/drizzle`, `./store/express`, `./store/nest` each `export * from "@eristack/backseat/<same>"` (`packages/groups/runtime/src/store/*/index.ts`).

## Class-A root names imported outside adapters (FACT)

Repo importers of `@eristack/backseat` root Class-A symbols today (excluding `packages/infrastructure/backseat` and group `backseat/**`): tests and docs reference `createBackseat`, `BackseatStore`, `createMemoryBackseatStore` via `./testing` and `./store` (B paths). Adapter sources import A types (`BackseatStore`, `BackseatDocument`, handlers) and `@eristack/runtime/store/adapters` (shim to `./adapters`). W13 table: 24 Class-A names live under `packages/infrastructure/backseat/src/{core,ports}/` until Phase 3.

## Per-adapter classification

| Member | Group | Src files | Size | Member `../` imports | Other packages | EASY/HARD |
| --- | --- | ---: | --- | --- | --- | --- |
| rbac | access | 6 | 28K | `../core/*`, `../rest` N/A | `@eristack/runtime/store/adapters`, `@eristack/backseat`, `@eristack/backseat/store`, `@eristack/backseat/testing` | **EASY** — core types/factories on `@eristack/access/rbac` |
| abac | access | 4 | 16K | `../core/*` | same backseat + runtime shim | **EASY** |
| pbac | access | 4 | 16K | `../core/*` incl. `BusinessPolicyDeniedError` (exported from `@eristack/access/pbac`) | same | **EASY** |
| jwt-auth | access | 7 | 28K | `../core/*`, `../rest/*` | same | **EASY** |
| doc-number | business | 8 | 32K | `../core/*`, `../rest/*`, **`../core/scope.js` (`normalizeScope`)**, **`../core/memory-*`** (latter on `./doc-number/testing`) | same | **HARD** — `normalizeScope` not on any public subpath (`packages/groups/business/src/doc-number/index.ts` has no export; FACT: `rg normalizeScope …/doc-number/**/index.ts` empty) |
| qups | business | 6 | 28K | `../core/*`, `../core/stores/types.js` (types exported from `@eristack/business/qups`) | same | **EASY** |
| hash-chained-ledger | business | 6 | 24K | `../core/*` | same | **EASY** |
| data-grid | runtime | 4 | 16K | `../core/*`, `../rest/*` | `@eristack/backseat/adapters` (epoch sibling uses adapters; data-grid register uses adapters + rest) | **EASY** |
| epoch | runtime | 6 | 24K | `../core/*`, `../rest/*` | `@eristack/backseat/adapters`, runtime shim | **EASY** |
| file-manager | files | 6 | 24K | `../core/*`, `../rest/*` | same | **EASY** |

**INFERENCE:** 9 EASY, 1 HARD (`doc-number`). Phase 2 moves EASY only; `doc-number` stays on group temporary exports until `normalizeScope` is exported or duplicated.

### HARD symbols (doc-number)

- `normalizeScope` from `packages/groups/business/src/doc-number/core/scope.ts` — used in `backseat/collections.ts`, `backseat/sequence-store.ts`.

### Tests to move with adapters (FACT)

| Adapter | Group test file |
| --- | --- |
| rbac | (none dedicated) |
| abac | (none) |
| pbac | `packages/groups/access/tests/pbac/backseat.errors.test.ts` |
| jwt-auth | `packages/groups/access/tests/jwt-auth/backseat.test.ts` |
| doc-number | `packages/groups/business/tests/doc-number/seed-formats.test.ts` (imports `seed-formats.js` — stays with doc-number HARD) |
| qups | (none) |
| hash-chained-ledger | `packages/groups/business/tests/hash-chained-ledger/backseat.test.ts` |
| data-grid | `packages/groups/runtime/tests/data-grid/backseat-execute.test.ts` |
| epoch | partial in `packages/groups/runtime/tests/epoch/core.test.ts` (dynamic import of backseat index — update import path only) |
| file-manager | `packages/groups/files/tests/file-manager/backseat.test.ts` |

## Phase 2 execution order (EASY)

1. rbac → abac → pbac → jwt-auth → qups → hash-chained-ledger → data-grid → epoch → file-manager (access batch, then business, runtime, files).
2. Per adapter: `git mv` `src/<m>/backseat` → `packages/infrastructure/backseat/src/modules/<m>/`; tests → `tests/modules/<m>/`; doc page from group `docs/<m>/backseat.md` → `docs/modules/<m>.md`.
3. Import fix pattern: member `../core|rest` → `@eristack/<group>/<m>` or `…/rest`; backseat `@eristack/backseat` → relative under `src/`; `@eristack/runtime/store/adapters` → `../../adapters/index.js`; `@eristack/backseat/store|testing` → `../../store|testing`.
4. backseat `package.json` + object `tsup` entries `modules/<m>/index`, `modules/<m>/store/index`; optional peers `@eristack/access`, `@eristack/business`, `@eristack/files`, `@eristack/runtime`; workspace devDeps for built groups.
5. Remove group `./<m>/backseat*` exports + tsup entries; update group `docs/index.md`.
6. Codemod: `@eristack/<group>/<m>/backseat` → `@eristack/backseat/modules/<m>` repo-wide (exclude `planning/`, `CHANGELOG.md`).
7. After each adapter: `pnpm --filter @eristack/backseat build` + `typecheck` + `test` and affected group filter.

## Phase 3 plan

Move Class-A definitions from `packages/infrastructure/backseat/src/{core/(errors,filter,json-error,types partial),ports}` into `packages/groups/runtime/src/store/`; split `index.ts` root exports so B stays on backseat root; backseat root/ports re-export A from `@eristack/runtime/store`; make `@eristack/runtime` a **required** peer of backseat. **Cycle watch:** `runtime` must not workspace-devDep `backseat` for store sources; adapters remain in backseat until a follow-up moves them per D12.

## Phase 4 plan

- `mapping.yaml`: moved adapters `status: port`; doc-number rows stay `backseat-adapter`.
- Extend `mapping.mjs --new` to resolve `@eristack/backseat/modules/*` port rows against backseat `exports`.
- Changesets: `patch` per touched package.
- `pnpm sync`, `pnpm install`, `pnpm install --frozen-lockfile`, `pnpm check`.

## Decisions needed

1. Export `normalizeScope` from `@eristack/business/doc-number` to unblock doc-number adapter move (recommended) vs keep HARD through Stage 2 gate.

## Blockers (pre-execution)

None identified for EASY batch.