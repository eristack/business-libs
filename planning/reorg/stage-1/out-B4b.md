# B4b output — backseat adapter moves

**FACT:** Plan written to `out-B4b-plan.md` before package edits. Branch: `mikevar/reorg` (unchanged).

## Per adapter

| Member | EASY/HARD | Moved | Evidence |
| --- | --- | --- | --- |
| rbac | EASY | **yes** | `packages/infrastructure/backseat/src/modules/rbac/`; exports `@eristack/backseat/modules/rbac` (+ `/store`); group `./rbac/backseat*` removed |
| abac | EASY | **yes** | `src/modules/abac/`; exports live; group exports removed |
| pbac | EASY | **yes** | `src/modules/pbac/`; module tests in `packages/infrastructure/backseat/tests/modules/pbac/` |
| jwt-auth | EASY | **yes** | `src/modules/jwt-auth/`; tests moved |
| doc-number | **HARD** | **no** | Still `packages/groups/business/src/doc-number/backseat/`; `normalizeScope` not on public `@eristack/business/doc-number` export |
| qups | EASY | **yes** | `src/modules/qups/` |
| hash-chained-ledger | EASY | **yes** | `src/modules/hash-chained-ledger/`; tests moved |
| data-grid | EASY | **yes** | `src/modules/data-grid/` |
| epoch | EASY | **yes** | `src/modules/epoch/` |
| file-manager | EASY (note) | **yes** | Required exporting `FileDuplicateClientUploadIdError` from `@eristack/files/file-manager`; `createMemoryStorageDriver` imported from `…/testing` |

**FACT:** `@eristack/backseat` build + typecheck + tests: `pnpm --filter @eristack/backseat test` — 52 passed, 1 skipped.

## Phase 3 (root A/B split)

**Not executed.** **INFERENCE:** Class-A store contract symbols (`BackseatStore`, errors, `jsonError`, ports) still live in `packages/infrastructure/backseat/src/{core,ports}/` while `core/types.ts` mixes A and B types; `@eristack/runtime/store` remains a re-export shim to `@eristack/backseat/ports` and adapters. Physical move + required `@eristack/runtime` peer on backseat needs a dedicated types split to avoid breaking the engine build.

## Decisions needed

1. Export `normalizeScope` from `@eristack/business/doc-number` to unblock **doc-number** adapter move (see plan).
2. **Size budget:** `@eristack/business` `./qups` ESM entry 40.8 KB > 32 KB fails `pnpm check` — waive in `tooling/checks/size.mjs` or shrink entry (not caused by backseat move; turbo 53/53 green).
3. Ratify expanded peer cycle baseline `c|groups|access,backseat,business,files,runtime` after optional group peers on `@eristack/backseat`.

## Blockers

- `pnpm check` exit **1** on size budget (`@eristack/business ./qups`). All other repo + turbo affected steps green on last run.
- Phase 3 deferred (see above); not a Phase 2 dependency.

## Verification

### `pnpm check` tail

```
size: FAILED

  - @eristack/business ./qups (./dist/qups/index.js) 40.8 KB > 32 KB — split the entry or add a reviewed waiver in tooling/checks/size.mjs

✗ size budget failed — rerun: node tooling/checks/size.mjs
```

**FACT:** Turbo affected before size: `Tasks: 53 successful, 53 total`.

### `pnpm install --frozen-lockfile`

**FACT:** Exit 0; output included `Lockfile is up to date`; **no** `doesn't match` line. Cyclic workspace warning among access/backseat/business (pre-existing pattern).

### Changed files

**FACT:** `git diff --stat` → **103 files changed**, 545 insertions, 545 deletions (excludes untracked `planning/reorg/stage-1/out-B4b*.md` and `.changeset/b4b-*.md` until added).

## Mapping / tooling

**FACT:** `node tooling/checks/mapping.mjs` OK; `node tooling/checks/mapping.mjs --new --group backseat` OK for `status: port` module rows. Doc-number rows remain `backseat-adapter`.

**FACT:** Peers baseline updated (`tooling/checks/peers-baseline.json`): removed stale `a|@eristack/backseat|@eristack/business`; cycle key expanded to include `business,files`.