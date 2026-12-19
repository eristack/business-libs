# S2: repo checks (execution, Step 2)

**Read first:** `../README.md`, `../../../CONTRIBUTING.md`, `../../../AGENTS.md` non-negotiables, `../directive.md` §12 D10, D11, D16, `../stage-0/out-W12-budgets-lint.md` (the spec you implement), `../stage-0/out-W9-peer-matrix.md`, `../mapping.yaml`, and the existing `tooling/check.mjs` plus `tooling/checks/publish-deps.mjs` (style to copy: plain Node ESM, no new dependencies, exit 1 with readable messages).

**You MAY create/edit only:** `tooling/checks/peers.mjs`, `tooling/checks/peers-baseline.json`, `tooling/checks/size.mjs`, `tooling/checks/mapping.mjs`, `tooling/check.mjs` (add the three entries only), `CONTRIBUTING.md` (one table row per new check, nothing else), `planning/reorg/stage-1/out-S2.md`. **Never:** `pnpm install`, `git commit/push/merge/reset`, `npm publish`, editing any `packages/**` file. Problems -> `## Blockers` in `out-S2.md`; do not improvise.

## Check 1: `peers.mjs` (rules a, b, c, d from W12 §4)
- Package list: same enumeration as `publish-deps.mjs` (publishable `@eristack/*`).
- Source scan: `.ts`/`.tsx` under each package `src/`, excluding `*.test.*`, `__tests__`, `tests/`. Collect bare import specifiers (static `from "x"`, `import("x")`, `require("x")`), normalise to package name (`@scope/name` or `name`; ignore `node:`/builtins and relative paths).
- **(a)** per package: every bare specifier must be in `dependencies` or `peerDependencies` of that package, or be the package itself. (Package granularity; per-subpath is future work.)
- **(b)** per package: for each export subpath, entry source = `src/<subpath-without-./>/index.ts` (root `.` = `src/index.ts`); if that file does not exist, check `tsup.config.*` `entry` for the mapping; if still unresolved record the subpath under Blockers and skip it. Crawl relative imports transitively to get that subpath's bare specifiers. A peer used by a proper non-empty subset of subpaths must have `peerDependenciesMeta[peer].optional === true`.
- **(c)** group graph acyclic. Group of an old package = for its `mapping.yaml` rows with status `port`, the segment right after `@eristack/` in `new`; rows with status `unchanged`/`backseat-adapter`/`planner-assigned-*` are ignored (keep their package name as its own group). Edge A->B if any member of A lists any member of B (peer or dependency, optional or not). Report every strongly connected component with more than one group.
- **(d)** `react` in `peerDependencies` must have `peerDependenciesMeta.react.optional === true`.
- **Baseline:** `peers-baseline.json` = sorted array of violation keys `"<rule>|<package>|<detail>"`. The check FAILS on (1) any violation not in the baseline, (2) any baseline key that no longer occurs ("stale: remove it from the baseline"). `node tooling/checks/peers.mjs --write-baseline` regenerates the file. Generate the initial baseline now. Expected counts per W12: a 3, b 5, c 1, d 8 (the repo changed since; report the real numbers and list any difference).

## Check 2: `size.mjs` (Option A, D16)
- Requires built `dist/`; if a package has none, skip it with a note (the check is placed after build in `check.mjs`, next to the exports check).
- For every `exports` entry's ESM file (`import` condition path), size in KB. Warn > 12 KB (print, exit 0), fail > 32 KB (exit 1).
- Waiver list at top of the file: `{"@eristack/ai-knowledge": ["."]}` plus any other entry that currently exceeds 32 KB; list each waived entry with its KB in `out-S2.md` so the planner can review. Waivers are the only way to pass today.

## Check 3: `mapping.mjs`
- Parse `planning/reorg/mapping.yaml` with a small line parser for exactly this format (`- old:`, `new:`, `status:`, `tiga_used:`; `null` allowed). No new dependency.
- Verify: (1) every `old` specifier = package + subpath that exists in that package's current `package.json` `exports`; (2) every current publishable `exports` subpath (all 70 packages) appears as an `old` row exactly once; (3) no duplicate `old`; (4) statuses are in `{port, unchanged, usage-gated, backseat-adapter, dropped, planner-assigned-A, planner-assigned-B, planner-assigned-PLANNER-SPLIT}`; (5) `new` is non-null unless status is `dropped`; (6) no two rows share the same non-null `new`. Exit 1 listing offenders.
- Flag `--new` (not used in CI yet): additionally verify each non-dropped `new` resolves to an `exports` entry of the new group package. Implement but do not wire.

## Wiring
In `tooling/check.mjs` add: `["peer lint", "node tooling/checks/peers.mjs"]` and `["mapping table", "node tooling/checks/mapping.mjs"]` with the cheap non-build checks, and `["size budget", "node tooling/checks/size.mjs"]` right after the existing `exports.mjs` line. Follow the file's existing structure exactly.

## Verification (paste results in out-S2.md)
1. `node tooling/checks/peers.mjs` passes with the baseline; then temporarily prove it fails: copy a package's `package.json` to a temp backup? NO: do not edit package files. Instead run with a one-off env var `PEERS_BASELINE=/tmp/empty.json` (support this override) and show it fails listing the baseline entries.
2. `node tooling/checks/mapping.mjs` passes. Report row count (expected 265) and any failure.
3. `node tooling/checks/size.mjs` after `pnpm build` is NOT required; if `dist` exists run it, else report skipped count.
4. `pnpm check` result (paste the tail). Unrelated failures: report, do not fix.
5. `git status --short`.

## Acceptance
Only the listed files changed. All three checks exit 0 on the current repo. Counts and waivers reported. Blockers empty or explained.
