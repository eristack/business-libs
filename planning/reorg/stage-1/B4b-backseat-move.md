# B4b: move backseat adapters into `@eristack/backseat/modules/<member>` and split the root (execution, Step 4b)

**State now:** all 9 group packages exist under `packages/groups/*`. Ten members still carry TEMPORARY backseat subpaths (see each `out-G-<group>.md` "Pending 4b"): access (rbac, abac, pbac, jwt-auth), business (doc-number, qups, hash-chained-ledger), runtime (data-grid, epoch), files (file-manager). Each lives at `packages/groups/<group>/src/<member>/backseat/` (+ `store/`) and is exported as `./<member>/backseat[/store]`. Final targets: `@eristack/backseat/modules/<member>[/store]` (`mapping.yaml` `new` values, status `backseat-adapter`). Also `packages/groups/runtime` has temporary `./store/*` re-export shims from `@eristack/backseat/*` (directive D13/D14: part A, the store contract, lives in runtime; part B, the dev tool, stays `@eristack/backseat`).

**Read first:** `../README.md`, `../../../CONTRIBUTING.md`, `../../../AGENTS.md`, `../directive.md` D12 to D14, `group-recipe.md`, all `out-G-*.md` "Pending 4b" and "Decisions", `../stage-0/out-W13-naming.md` (A/B table of backseat root names), `../mapping.yaml`.

**Rules:** same forbidden actions as `G-group-port.md` (no commit/push/merge/reset/publish; install last; do not weaken checks). You may edit `packages/groups/**`, `packages/infrastructure/backseat/**`, `tooling/**`, `planning/reorg/mapping.yaml`, root `package.json`, `.changeset/**`, docs/skills/recipes that mention the moved paths. Judgement calls -> `## Decisions needed`; anything you cannot do safely -> `## Blockers` and leave that adapter where it is, still working.

## Phase 1: plan (write `out-B4b-plan.md` BEFORE editing)
For each of the 10 adapters: files, size, and every import in its `backseat/**` source and tests that reaches into its own member's internals (relative `../` imports outside `backseat/`), plus imports of other members. Classify: **EASY** (imports only symbols already exported by the member's public subpaths) or **HARD** (needs internal symbols). For HARD, list the symbols. Also list which backseat root names (W13 table, class A) other code imports today, and what the `runtime/store/*` shims re-export.

## Phase 2: execute for EASY adapters only
For each EASY adapter:
1. `git mv` its `backseat/` dir to `packages/infrastructure/backseat/src/modules/<member>/` (tests to `packages/infrastructure/backseat/tests/modules/<member>/`, docs to `packages/infrastructure/backseat/docs/modules/<member>.md`).
2. Fix imports: references to the member's own symbols become `@eristack/<group>/<member>[/sub]` (public subpaths); references to backseat core become relative paths inside the backseat package.
3. Add exports `./modules/<member>` and `./modules/<member>/store` to backseat `package.json` and tsup config (object-style `entry` map as in the group ports so `dist/modules/<member>/` is correct). Group package peers become OPTIONAL peers of `@eristack/backseat` (one per group used); remove the temporary `./<member>/backseat*` exports, tsup entries, docs mentions and skill mentions from the group package. Update the group's `docs/index.md` table.
4. Run the codemod style rewrite for consumers: replace `@eristack/<group>/<member>/backseat[/store]` with `@eristack/backseat/modules/<member>[/store]` repo-wide (apps, tests, docs, skills, recipes), excluding `planning`, `CHANGELOG.md`.
5. After each adapter: `pnpm --filter <both packages> build typecheck test` (separate script runs per package, not combined) must pass before the next.

## Phase 3: root split (A/B) — only if Phase 2 left no Blockers that depend on it
Implement the minimal version: `@eristack/runtime/store` already re-exports the class-A names from `@eristack/backseat`; make the direction REAL for the 23 names classified A: move their definitions into `packages/groups/runtime/src/store/` and make `@eristack/backseat` re-export them FROM `@eristack/runtime/store` (backseat then peers `@eristack/runtime` as a required peer). If this creates a workspace build cycle you cannot break cleanly, STOP, revert this phase only, and report under Blockers with the cycle path.

## Phase 4: bookkeeping
`mapping.yaml`: for moved adapters set status to `port` (new is now real); keep others as `backseat-adapter`. Extend `tooling/checks/mapping.mjs --new` to also verify `@eristack/backseat/modules/*` rows that are `port` resolve. Peers baseline: regenerate only if keys went stale, show diff. Changesets: one per touched package (`patch`). `pnpm sync`. Then `pnpm install`, `pnpm install --frozen-lockfile` clean, `pnpm check` green.

## Output `out-B4b.md`
Per adapter: EASY/HARD, moved or not, evidence. Phase 3 result. Decisions needed. Blockers. `pnpm check` tail, frozen-lockfile result, changed files count.

## Acceptance
`pnpm check` exit 0; no temporary backseat export remains for any adapter marked moved; every moved adapter has its tests running in the backseat package; no workspace dependency cycle introduced.
