# S4a: deprecate old backseat paths (execution, Step 4a; NON-BREAKING, docs and JSDoc only)

**Read first:** `../README.md`, `../../../CONTRIBUTING.md`, `../../../AGENTS.md` (run the Intent `load` for each package you touch as it says; if network is refused use `pnpm exec intent load <id>`), `../mapping.yaml` (the rows with status `backseat-adapter` or `dropped` are your source of truth), `../stage-0/out-W13-naming.md` (backseat root only).

**Purpose:** the next release of old packages is the LAST old-structure release. Mark the old `/backseat` paths deprecated, point to the new location, change NO behaviour, remove NOTHING. Alternatively named: "deprecation notices, no code moves".

**Rules (all workers):** edit only the paths in your batch (below) plus your own `.changeset/*.md` and `planning/reorg/stage-1/out-S4a-<batch>.md`. No `pnpm install`, no `pnpm sync`, no `pnpm check` (the planner runs them; concurrent runs collide), no git commit/push/merge/reset, no publish. Run only your own packages' `build`, `typecheck`, `test` via `pnpm --filter <pkg> ...`. Problems -> `## Blockers` in your output file.

## Per package batch recipe
For each package P in your batch, for each mapping row whose `old` starts with `@eristack/P/backseat` (the entry `./backseat` and, if present, `./backseat/store`):
1. **JSDoc:** locate the entry source (`src/backseat/index.ts`, `src/backseat/store/index.ts`) and the definition site of every exported function, class and const (follow re-exports; type-only exports are skipped). Add an `@deprecated` line to its JSDoc (create a JSDoc block if missing, keep existing text). Text:
   - status `backseat-adapter`: `@deprecated Moves to <new> with the group migration (old path stays until then).` where `<new>` is the row's `new` value.
   - status `dropped`: `@deprecated Removed with the group migration; no replacement (Backseat is a frozen dev tool).`
   If one entry exports more than 15 symbols, annotate only the factory/register-style functions and list in your output file which symbols you skipped and why.
2. **Docs:** at the very top of `docs/backseat.md` (or the doc that documents the backseat subpath; find with `rg -l "/backseat" packages/*/P/docs`), insert exactly this banner (fill `<new>` or the removal sentence):
   `> **Deprecated path.** \`@eristack/P/backseat\` moves to \`<new>\` with the group migration; it keeps working until then.`
   or for dropped: `> **Deprecated path.** \`@eristack/P/backseat\` is removed with the group migration; there is no replacement.`
   Also fix any skill file that tells agents to use this path: add `(deprecated, see docs)` right after the specifier, one occurrence per skill file, nothing else.
3. **Changeset:** one file per package `.changeset/<P>-deprecate-backseat-path.md` with `"@eristack/P": patch` and one line: `Deprecate the /backseat subpath(s); they move with the group migration.`

## Verification per package (paste short results)
`pnpm --filter @eristack/P build typecheck test`. Confirm with `git diff --stat` that no file outside your batch changed, and `git diff -- packages | rg "^[-+]" | rg -v "^(\+\+\+|---)"` shows ONLY added comment/banner/skill-annotation lines (no deleted code lines). Paste the count of non-comment added lines (must be 0).

## Batches
- **B1:** doc-number, financial-ledger, qups, stock-movement, valuations. Output `out-S4a-B1.md`. (`packages/capability/*`)
- **B2:** abac, data-grid, epoch, file-manager, hash-chained-ledger. Output `out-S4a-B2.md`.
- **B3:** jwt-auth, payment-manager, pbac, rbac. Output `out-S4a-B3.md`. (payment-manager has only `./backseat`, dropped.)
- **B4 (backseat root, package `@eristack/backseat` only):** for each of the 24 names classified `A` in `../stage-0/out-W13-naming.md`, add `@deprecated Moves to @eristack/runtime/store with the group migration; import path unchanged until then.` at the definition site. Also add to backseat docs index a short "Deprecations" section (5 lines) listing the 4 dropped adapters and the move of adapters to `@eristack/backseat/modules/<pkg>`. Changeset `.changeset/backseat-deprecate-store-names.md`. Output `out-S4a-B4.md`. Do not touch the 30 B names or any behaviour.

## Acceptance
Zero non-comment added lines. Every `backseat-adapter`/`dropped` row in your batch has its entry annotated (or an explained skip). All package tests pass unmodified.
