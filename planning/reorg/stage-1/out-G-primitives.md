# G output — `@eristack/primitives` (18 members)

## Step status

| Step | Status | Evidence |
| --- | --- | --- |
| 1 Codemod verify | done | `node tooling/reorg/codemod.selftest.mjs` → `codemod.selftest: OK` |
| 2 Move (`git mv`) | done | 18× `src`/`tests`/`docs` + 21 skills → `packages/groups/primitives/`; metadata `git rm`; `git ls-files packages/primitive/*` → **0** (removed stray `tmp-doc-check.mjs`) |
| 3 Intra-group imports | done | `currency-pair/core/pair.ts` → `../../money/index.js`; `fiscal-calendar/core/*` → `../../timestamp/index.js`; `fiscal-calendar` test → `../../src/timestamp/index.js`; tests `../src/` → `../../src/<member>/` |
| 4 `package.json` merge | done | 51 `./<member>` exports (incl. `money/react/fields`, `timestamp/react/fields`); merged deps/peers; all adapter peers optional per member union |
| 5 Repo-wide rewrite | done | `codemod.mjs --group primitives --write packages apps README.md AGENTS.md tooling` → **1176 replacements, 355 files** |
| 6 Root wiring | done | Root `devDependencies` + `intent.skills` → single `workspace:@eristack/primitives`; `pnpm-workspace.yaml` + root overrides; `apps/web` site → one `primitives` slug |
| 7 Peer / publish hygiene | done | Collapsed `@eristack/primitives/*` workspace peers on group packages to `@eristack/primitives`; `tooling/checks/publish-deps.mjs` runtime/business map updated; `peers-baseline.json` `b\|` keys → primitives |
| 8 Changeset | done | `.changeset/primitives-initial.md` |
| 9 Install + sync + check | done | `pnpm install` (last); `pnpm sync`; `pnpm check` exit **0** |
| 10 Mapping acceptance | done | `node tooling/checks/mapping.mjs --new --group primitives` (below) |

## Final `pnpm check` tail (FACT)

```
  ✓ peer lint (0.1s)
  ✓ mapping table (0.0s)
  ✓ turbo build typecheck test (affected) (18.6s)
  ✓ build every package (cache hits) (0.3s)
  ✓ export maps resolve to dist (0.1s)
  ✓ size budget (0.0s)
  ✓ ticket.yaml subscriptions (0.1s)
  ✓ drizzle integration suites covered (0.0s)

✓ check passed
```

## `pnpm install --frozen-lockfile` (FACT)

```
Lockfile is up to date, resolution step is skipped
Already up to date
```

No `doesn't match` line in output.

## Mapping acceptance (FACT)

```
node tooling/checks/mapping.mjs --new --group primitives
mapping: OK — 266 rows, 265 current exports across 16 packages
```

## Changed files count (FACT)

`git status --short | wc -l` → **770** (incl. output + gotcha edits)

## Codemod `--write` outside `packages/groups/primitives` (FACT)

**1176** replacements in **355** files. Sample 10:

1. `packages/groups/business/src/qups/...` (money/timestamp imports)
2. `packages/groups/access/package.json` (entity-id peers)
3. `packages/groups/ui/package.json`
4. `packages/groups/runtime/package.json`
5. `packages/infrastructure/backseat/src/core/create-backseat.ts`
6. `packages/ai/ai-knowledge/knowledge/recipes.yaml`
7. `apps/web/src/lib/site.ts`
8. `package.json` (root)
9. `packages/registries/iso-3166/docs/index.md`
10. `tooling/checks/publish-deps.mjs`

## Size budget (FACT)

`node tooling/checks/size.mjs` via `pnpm check` — exit 0, no waivers added.

## Pending 4b

None (no `backseat-adapter` rows for primitives members).

## Decisions needed

| Topic | Conservative choice taken |
| --- | --- |
| Cross-group `peerDependencies` | Codemod left `@eristack/primitives/<member>` semver peers; pnpm tried to fetch them from npm. Collapsed to single `@eristack/primitives` peer on all consuming group packages; subpaths remain import paths only. |
| `publish-deps.mjs` | `@eristack/runtime` required peers → `@eristack/primitives`; `@eristack/doc-number` row → `@eristack/business` + `@eristack/primitives`. |
| `peers-baseline.json` | `b\|…\|@eristack/entity-id` → `@eristack/primitives`; kept `c\|groups\|access,backseat,runtime` unchanged (primitives not in cycle). |
| `recipes.yaml` `packages[].name` | All primitive recipe rows use `@eristack/primitives` (not `@eristack/primitives/money`). |
| Marketing prose | Some unquoted `@eristack/money` in `apps/web` ecosystem/get-started copy and generated `catalog.ts` descriptions on *business* skills still name legacy npm ids — `pnpm check` green; optional editorial pass. |
| Root `README.md` packages table | `pnpm sync` block lists 16 packages but table rows omit several group packages (pre-existing generator quirk on branch); updated hero install lines to `@eristack/primitives`. |

## Blockers

None.

## Done means (group-recipe.md)

- [x] `pnpm check` exit 0
- [x] `node tooling/checks/mapping.mjs --new --group primitives` exit 0
- [x] No tracked files under old `packages/primitive/<member>/` package trees
- [x] `packages/groups/primitives/dist/` satisfies exports (check: export maps resolve)
- [x] `group-recipe.md` gotcha appended (`primitives` export-key + peer collapse)