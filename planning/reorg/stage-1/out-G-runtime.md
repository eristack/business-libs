# G output — `@eristack/runtime` group

## Step status

| Step | Status | Evidence |
| --- | --- | --- |
| 1 Codemod | done | `node tooling/reorg/codemod.selftest.mjs` → OK; dry-run sample OK |
| 2 Move (`git mv`) | done | `git ls-files packages/infrastructure/{rest,logger,vercel-adapters} packages/service/{health,idempotency,outbox,rate-limit,epoch,data-grid}` → **0** |
| 3 Intra-package tests | done | `tests/<member>/` → `../../src/<member>/` |
| 4 `package.json` merge | done | **49** export subpaths (43 port + 6 temporary `store/*` re-exports + 4 backseat temp on data-grid/epoch) |
| 4b Backseat temp | done | `./data-grid/backseat`, `./data-grid/backseat/store`, `./epoch/backseat`, `./epoch/backseat/store` |
| 5 Repo-wide rewrite | done | Codemod `--write` → **808 replacements, 249 files** + site/recipes/peers/prose/overrides |
| 6 Checks tooling | done | `publish-deps.mjs` runtime map; `peers.mjs --write-baseline` (12 keys); `codemod.mjs` port-only filter |
| 7 Changeset | done | `.changeset/runtime-initial.md` |
| 8 Install + sync + check | done | `pnpm install` (last); `pnpm sync`; `pnpm check` → exit **0** |
| 9 `group-recipe.md` gotcha | done | runtime codemod status filter + store re-export shims |

### Cross-member imports (FACT)

`rg 'from ["'\'']@eristack/(rest|logger|health|epoch|data-grid)' packages/groups/runtime/src` → **0** between runtime members (epoch/data-grid backseat use `@eristack/backseat/adapters`).

### Final `pnpm check` tail (FACT)

```
  ✓ recipe trigger overlap (0.1s)
  ✓ planning backlog (0.0s)
  ✓ peer lint (0.2s)
  ✓ mapping table (0.0s)
  ✓ turbo build typecheck test (affected) (0.4s)
  ✓ build every package (cache hits) (0.3s)
  ✓ export maps resolve to dist (0.1s)
  ✓ size budget (0.0s)
  ✓ ticket.yaml subscriptions (0.1s)
  ✓ drizzle integration suites covered (0.0s)

✓ check passed
```

### Mapping acceptance (FACT)

```
node tooling/checks/mapping.mjs --new --group runtime
mapping: OK — 266 rows, 271 current exports across 42 packages
```

### `pnpm install --frozen-lockfile` (FACT)

Exit **0**; stdout contained **no** `doesn't match` line (`rg "doesn't match"` → empty).

### Changed files count (FACT)

`git status --short | wc -l` → **475**

### Codemod `--write` outside `packages/groups/runtime` (FACT)

**249 files** (command stderr: 808 replacements). Sample (10):

1. `README.md`
2. `AGENTS.md` (refreshed by `pnpm sync`)
3. `package.json` (root devDeps + `pnpm.overrides` for workspace peers)
4. `apps/web/src/lib/site.ts` (nine slugs → one `runtime`)
5. `packages/ai/ai-knowledge/knowledge/recipes.yaml`
6. `packages/service/opinion/package.json` + `src/**` (`@eristack/runtime/rest`)
7. `packages/groups/access/package.json` (peer `@eristack/runtime`)
8. `packages/infrastructure/backseat/package.json` (peer `@eristack/runtime`, no workspace devDep — breaks turbo cycle)
9. `packages/capability/doc-number/package.json`
10. `tooling/checks/publish-deps.mjs`

## Pending 4b

| Package | Temporary subpaths | Source dir |
| --- | --- | --- |
| `@eristack/runtime` | `./data-grid/backseat`, `./data-grid/backseat/store` | `packages/groups/runtime/src/data-grid/backseat/` |
| `@eristack/runtime` | `./epoch/backseat`, `./epoch/backseat/store` | `packages/groups/runtime/src/epoch/backseat/` |

Final mapping target (unchanged): `@eristack/backseat/modules/data-grid` (+ `/store`), `@eristack/backseat/modules/epoch` (+ `/store`).

Also temporary until Stage 3: `./store`, `./store/adapters`, `./store/client`, `./store/drizzle`, `./store/express`, `./store/nest` re-export `@eristack/backseat/*` from `packages/groups/runtime/src/store/`.

## Decisions needed

1. **Peer package name (FACT):** Downstream `peerDependencies` use `@eristack/runtime` (not subpath package names). Imports stay `@eristack/runtime/<member>/…`. Root `pnpm.overrides` maps `@eristack/runtime` and `@eristack/access` to `workspace:*` for optional peer resolution.
2. **Site catalog (FACT):** Nine slugs (`rest`, `logger`, `vercel-adapters`, `health`, `idempotency`, `outbox`, `rate-limit`, `epoch`, `data-grid`) → single `slug: "runtime"`.
3. **`recipes.yaml` (FACT):** `packages[].name` must be `@eristack/runtime` (not `@eristack/runtime/data-grid`); load ids `@eristack/runtime#<skill>`.
4. **Build cycles (FACT):** `backseat` ↔ `runtime`: no `@eristack/runtime` workspace **devDependency** on `backseat` (turbo cycle); optional peer only + root override. `data-grid` `assignment-scope` test imports `../../../access/src/…` (same pattern as access port decision 4). Epoch/data-grid backseat register imports `@eristack/backseat/adapters` directly, not self-`@eristack/runtime/store/adapters`.
5. **`opinion` (FACT):** Not moved (stays `business` group scope); codemod still rewrote `@eristack/rest` → `@eristack/runtime/rest` in opinion source.
6. **`store/*` shims (FACT):** `runtime/store/*` entries are forward re-exports until backseat A-layer source lands in `runtime` (Stage 3); codemod fixed to skip `planner-assigned-*` rows.

## Blockers

(None at handoff — `pnpm check` exit 0.)

## Done means

- [x] `pnpm check` exit 0
- [x] `node tooling/checks/mapping.mjs --new --group runtime` exit 0
- [x] No tracked files under old member package dirs
- [x] `packages/groups/runtime/dist/` satisfies exports
- [x] `group-recipe.md` gotcha appended for runtime