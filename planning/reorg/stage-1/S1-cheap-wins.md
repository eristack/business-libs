# S1: cheap wins (execution, Step 1)

**Read first:** `../README.md` (note: Stage 1 is EXECUTION, so you MAY edit the files listed below; nothing else), `../../../CONTRIBUTING.md`, `../../../AGENTS.md` non-negotiables. Do not read `archive/` or `packages/ai/ai-knowledge/src/generated/*`.

**Hard rules:** edit only the files named per task. No `pnpm install`, no `git commit/push/merge/rebase/reset`, no `npm publish`. One changeset file per package, bump level `patch`. If any verification step shows the premise is wrong, DO NOT improvise: revert that task's edits and list it under `## Blockers`.

**Output:** `planning/reorg/stage-1/out-S1.md` (what you changed per task, verification evidence, blockers) plus the edits below.

## Task 1: backseat unused peers
File: `packages/infrastructure/backseat/package.json`.
Premise (from W3/W9): peers `@eristack/abac`, `@eristack/rbac`, `@eristack/timestamp`, `@eristack/data-grid`, `@eristack/doc-transitions` are declared but never imported anywhere under `packages/infrastructure/backseat/src` or `tests`.
1. VERIFY each with `rg "@eristack/<name>" packages/infrastructure/backseat --glob '!node_modules' --glob '!dist'`. Paste the result counts in the output. Only a peer with ZERO hits in src/tests/docs-code-samples is removable. Hits in `docs/` prose do not block.
2. For each removable peer: delete it from `peerDependencies`, `peerDependenciesMeta`, and `devDependencies` (if present).
3. Add `.changeset/backseat-drop-unused-peers.md` (`"@eristack/backseat": patch`, one-line body).

## Task 2: payment-manager stripe peer
File: `packages/service/payment-manager/package.json`.
Premise: the `stripe` peer is declared but never imported (the Stripe client is injected).
1. VERIFY: `rg "from ['\"]stripe['\"]|require\(['\"]stripe" packages/service/payment-manager/src` must be empty.
2. If empty: remove `stripe` from `peerDependencies`, `peerDependenciesMeta`, `devDependencies`. Also fix any doc line in `packages/service/payment-manager/docs/` that says it is a required install (edit only that sentence; say the client is injected).
3. Add `.changeset/payment-manager-drop-stripe-peer.md` (patch).

## Task 3: jwt-auth zod optional
File: `packages/service/jwt-auth/package.json`.
1. VERIFY where zod is imported: `rg "from ['\"]zod" packages/service/jwt-auth/src`. List the files. Core files (`src/core/**`) importing zod => premise wrong, STOP and put under Blockers.
2. Else: set `peerDependenciesMeta.zod.optional = true` (create the entry if missing), matching the format sibling packages use (`packages/service/idempotency/package.json`).
3. Add `.changeset/jwt-auth-zod-optional.md` (patch).

## Task 4: release.yml manual trigger + CONTRIBUTING note
1. `.github/workflows/release.yml`: add `workflow_dispatch:` under `on:` (keep the existing `workflow_run` trigger untouched). The `if:` condition on the job currently gates on the workflow_run event: adjust it minimally so a manual dispatch from `main` is allowed (`github.event_name == 'workflow_dispatch' || (existing condition)`). Do not change anything else.
2. `CONTRIBUTING.md`: in the release section add 3 lines: green CI does not mean released; the Release workflow runs separately after CI on `main` (see the Actions "Release" workflow); it can be re-run manually via "Run workflow". No other edits.

## Verification (run all, paste summaries)
- `pnpm check` (if it fails for reasons unrelated to your edits, paste the first failing task and mark it unrelated, do not fix).
- `git status --short` and `git diff --stat`.

## Acceptance
Only these paths changed: backseat/payment-manager/jwt-auth `package.json`, up to one payment-manager doc file, 3 new changesets, `release.yml`, `CONTRIBUTING.md`, and `stage-1/out-S1.md`. If lockfile drift is suspected, say so; do NOT run install.
