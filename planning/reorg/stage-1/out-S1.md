# S1 output — cheap wins

Worker branch: `mikevar/dev` (per assignment).

## Task 1: backseat unused peers — **done**

### Verification (`rg "@eristack/<name>" packages/infrastructure/backseat --glob '!node_modules' --glob '!dist'`)

| Peer | Hits | Removable? |
| --- | --- | --- |
| `@eristack/abac` | 2 (`package.json` only) | FACT — 0 in `src/`, `tests/` |
| `@eristack/rbac` | 4 (`package.json` + `docs/` prose) | FACT — 0 in `src/`, `tests/` |
| `@eristack/timestamp` | 2 (`package.json` only) | FACT — 0 in `src/`, `tests/` |
| `@eristack/data-grid` | 3 (`package.json` + `docs/graduation.md` prose) | FACT — 0 in `src/`, `tests/` |
| `@eristack/doc-transitions` | 2 (`package.json` only) | FACT — 0 in `src/`, `tests/` |

`rg` on `packages/infrastructure/backseat/src` and `.../tests` for all five names: **0 matches** each.

### Edits

Removed from `packages/infrastructure/backseat/package.json`: `peerDependencies`, `peerDependenciesMeta` for all five. None were in `devDependencies`.

Changeset: `.changeset/backseat-drop-unused-peers.md`.

## Task 2: payment-manager stripe peer — **done**

### Verification

`rg "from ['\"]stripe['\"]|require\(['\"]stripe" packages/service/payment-manager/src` — **empty** (FACT).

### Edits

Removed `stripe` from `peerDependencies` and `peerDependenciesMeta` in `packages/service/payment-manager/package.json`. (`devDependencies` had no `stripe`.)

Updated `packages/service/payment-manager/docs/getting-started.md` install notes: Stripe SDK is app-installed and injected, not an `@eristack/payment-manager` peer.

Changeset: `.changeset/payment-manager-drop-stripe-peer.md`.

## Task 3: jwt-auth zod optional — **done**

### Verification

`rg "from ['\"]zod" packages/service/jwt-auth/src`:

- `packages/service/jwt-auth/src/zod/schemas.ts` — only hit (FACT).

No imports under `src/core/**` — premise holds.

### Edits

Added `peerDependenciesMeta.zod.optional: true` in `packages/service/jwt-auth/package.json` (format matches `packages/service/idempotency/package.json`).

Changeset: `.changeset/jwt-auth-zod-optional.md`.

## Task 4: release.yml manual trigger + CONTRIBUTING — **done**

### Edits

- `.github/workflows/release.yml`: added `workflow_dispatch:`; extended job `if:` with `(github.event_name == 'workflow_dispatch' && github.ref == 'refs/heads/main') || (existing workflow_run condition)`.
- `CONTRIBUTING.md`: three-line note under **Releases** that green CI ≠ released, Release workflow is separate, manual **Run workflow** available.

## Blockers

_(none)_

## Verification

### `pnpm check`

Exit **0**. Summary: sync/docs/agents OK; changesets OK (3 pending); publish-deps OK; turbo affected **213/213** tasks; exports + integration coverage OK.

### `git diff --stat`

```
 .github/workflows/release.yml                            |  4 +++-
 CONTRIBUTING.md                                          |  2 ++
 packages/infrastructure/backseat/package.json            | 15 ---------------
 packages/service/jwt-auth/package.json                   |  3 +++
 packages/service/payment-manager/docs/getting-started.md |  4 ++--
 packages/service/payment-manager/package.json            |  3 ---
 (+ 3 new .changeset/*.md, planning/reorg/stage-1/out-S1.md)
```