# Migration plan (Stage 4): execution order for the reorg

Status: DRAFT by planner. Execution has NOT started. Source of truth for names: `mapping.yaml`. Decisions: `directive.md` §12 (D1-D17). Owner polish pass happens before step 0.

## Principles
- Each step is one small PR-sized commit series that leaves `pnpm check` green. Never a big bang.
- New group packages are built **by moving source with `git mv`**, not rewriting. Old packages stay publishable until step 9.
- Order follows the group graph, bottom first: primitives -> runtime -> access -> business -> drizzle -> ui -> comms/payments/files -> backseat.
- One worker per step; planner reviews diff against the step's acceptance before the next step starts.

## Step 0: preconditions (owner)
Polish pass on decisions. Create npm trusted-publishing records for the 11 new names (bootstrap publish `0.0.1` first). Branch for the work, off `mikevar/dev`.

## Step 1: cheap wins (independent, can run now)
Remove 5 unused backseat peers; remove unused `stripe` peer; `jwt-auth` `zod` optional; `workflow_dispatch` in `release.yml`. Each with changeset. Acceptance: `pnpm check` green.

## Step 2: tooling first
Add `tooling/checks/peers.mjs` (rules a-d, baseline), size check Option A (D16), and a check that every row in `mapping.yaml` resolves. Move `out-W7-mapping.yaml` to `planning/reorg/mapping.yaml` as the live file. Acceptance: checks pass with baseline; baseline file lists exactly today's violations.

## Step 3: jwt-auth session-grid, ADDITIVE (D15; W10 showed removal is breaking, so removal moves to 4b)
Add core `listActiveSessions(subject): Promise<AuthSession[]>` (no data-grid) and a new `./session-grid` subpath (schema + server grid helper). Mark `listSessions` on core, client and react `@deprecated` (still working). `data-grid` stays a declared peer until 4b. Client/react session helpers are relocated to `./session-grid` in 4b together with the group move. Acceptance: old API untouched, new API tested, mapping/exports/peer checks green.

## Step 4a: backseat restructure, NON-BREAKING (ships in the final old release)
Split the root per the W13 table: add the A subpaths (`store` family) and mark the moved names `@deprecated` in the old locations (re-export, do not remove). Add `@eristack/backseat/adapters/<pkg>` for the 20 surviving adapters as ADDITIONS; leave the old `<pkg>/backseat[/store]` subpaths in place, marked `@deprecated`. Do NOT delete anything. Acceptance: every old specifier still resolves; every new specifier in `mapping.yaml` resolves; docs list the old paths as deprecated.

## GATE: final old-structure release
After Steps 1-4a: update each touched package's changelog/README with the old->new mapping rows that apply to it; one changeset per package (`patch` on 0.x); verify the npm token/trusted publishing works for all packages BEFORE merging the Version Packages PR; release; then tag the commit `old-structure-final`. Anything after this tag may break old consumers.

## Step 4b: backseat restructure, BREAKING (ships with the new structure, after the gate)
Make `jwt-auth`'s `data-grid` peer optional and relocate its client/react session helpers into `./session-grid`, removing the deprecated `listSessions` variants. Remove the deprecated old subpaths: the 20 `<pkg>/backseat[/store]` adapters (moved), the 4 dropped adapters (financial-ledger, stock-movement, valuations, payment-manager), the duplicated root exports. Acceptance: no package imports `@eristack/backseat`; Tiga's 8 used specifiers each have a mapping row.

## Step 5: build group packages (one per commit series, graph order)
primitives, runtime(+store), access, business(+opinion), drizzle, ui, comms, payments, files. Registries and standalone stay. For each: new `packages/<layer>/<group>/` skeleton, `git mv` member `src`, one `exports` map from mapping.yaml, one `package.json` with the peer union (optional where W9 says), docs/skills/recipes moved with it, size check green. Acceptance per group: build + typecheck + tests green; exports equal the mapping rows exactly (checked by the Step 2 check).

## Step 6: docs, skills, recipes
Rewrite Intent skills, recipes and `#upgrading-eristack` from mapping.yaml. Run `pnpm sync`. Acceptance: `pnpm check` green; no skill mentions an old specifier except in the upgrade table.

## Step 7: Tiga dry run (read-only on Tiga)
Script a codemod from mapping.yaml, run it in a scratch copy of Tiga, run its typecheck. Report only; owner decides whether to apply.

## Step 8: release
Changesets: first release of each new group at `0.1.0` (one package per file). Old packages: last release with a deprecation README line.

## Step 9: cutover (owner)
`npm deprecate` old names with the new specifier; remove old package folders after a grace period chosen by the owner.

## Risks to watch
- Step 5 `access` depends on Step 3; do not reorder. Nothing breaking before the GATE.
- Registries are large (`id-wilayah` 7 MB): keep as separate packages (budget waiver).
- W11 evidence for Tiga was partial; verify Step 4 against the real Tiga repo in Step 7 before deleting anything published.
