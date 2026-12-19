# G: port one group (execution, Step 5, repeatable)

**Read first:** `../README.md`, `../../../CONTRIBUTING.md`, `../../../AGENTS.md`, `group-recipe.md` (THE procedure; follow it step by step), `out-P1.md` (what went wrong/right last time), `../mapping.yaml` rows of your group, `../directive.md` §12.

You are told in your prompt: `<group>`, its member packages and their current directories. Everything else is here.

## Rules
- Follow `group-recipe.md` exactly. Same allowed/forbidden actions as `P1-pilot-messaging.md` "Hard rules" (no git commit/push/merge/reset, no publish, never touch `../tiga-sekawan-erp`, do not touch other groups' source; `pnpm install` once, with full permissions).
- Do not weaken or waive any check. If a check blocks you, stop that part, record under `## Blockers`, leave the repo in a state where the failing step is clear.
- Judgement calls go under `## Decisions needed` in `out-G-<group>.md` with the conservative choice taken.

## Backseat and dropped rows (new rule, applies to this and every group)
Mapping rows for a member's `./backseat` and `./backseat/store`:
- status `dropped` (financial-ledger, stock-movement, valuations, payment-manager): do NOT port. Delete that source dir (`src/backseat`), its tests, its docs file and its skill mentions of the path; remove the row's subpath from tsup entries and exports. Update docs index to not list it.
- status `backseat-adapter` (doc-number, qups, abac, data-grid, epoch, file-manager, hash-chained-ledger, jwt-auth, pbac, rbac): port the source AS IS and TEMPORARILY export it at `./<member>/backseat` and `./<member>/backseat/store` of the group package, so nothing breaks. In `mapping.yaml` leave `new` untouched (it is the FINAL target `@eristack/backseat/modules/...`); the `mapping.mjs --group` check must skip these rows. List every such temporary export under `## Pending 4b` in your output (package, subpaths, source dir). A later step moves them into `@eristack/backseat`.

## Output `planning/reorg/stage-1/out-G-<group>.md`
Step status, `pnpm check` tail, `mapping.mjs --new --group <group>` result, changed-file count, files outside `packages/groups/<group>` that the codemod rewrote (count and a sample of 10), `## Pending 4b`, `## Decisions needed`, `## Blockers`. If you discover a recipe gap, ALSO append a dated bullet to `group-recipe.md` "Gotchas".

## Acceptance
Done-means checklist in `group-recipe.md` all ticked and `pnpm check` exit 0.
