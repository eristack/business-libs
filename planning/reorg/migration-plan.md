# Migration plan (Stage 4): execution order for the reorg

Status: DRAFT by planner. Execution has NOT started. Source of truth for names: `stage-0/out-W7-mapping.yaml`. Decisions: `directive.md` §12 (D1-D17). Owner polish pass happens before step 0.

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

## Step 3: jwt-auth decoupling (D15)
Create `./session-grid` subpath, move data-grid code, mark `data-grid` peer optional. Acceptance: no import of `@eristack/data-grid` outside that subpath (rule a/b green for jwt-auth).

## Step 4: backseat restructure (D13, D14)
Split root per W13 table. Create `runtime` store subpaths (A). Move adapters into `backseat/adapters/<pkg>`. Delete the 4 dropped subpaths with their docs/skills/recipes. Acceptance: Tiga's 8 used specifiers have a mapping row; no package imports `@eristack/backseat`.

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
- Step 5 `access` depends on Step 3; do not reorder.
- Registries are large (`id-wilayah` 7 MB): keep as separate packages (budget waiver).
- W11 evidence for Tiga was partial; verify Step 4 against the real Tiga repo in Step 7 before deleting anything published.
