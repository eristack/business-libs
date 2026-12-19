# G output — `@eristack/access` group

## Step status

| Step | Status | Evidence |
| --- | --- | --- |
| 1 Codemod | done | `node tooling/reorg/codemod.selftest.mjs` → `codemod.selftest: OK` |
| 2 Move (`git mv`) | done | `git ls-files packages/service/{rbac,abac,pbac,jwt-auth,oauth,api-key}` → `0` |
| 3 Intra-package tests | done | `tests/<member>/` → `../../src/<member>/`; dynamic `import()` paths fixed in jwt-auth + abac tests |
| 4 `package.json` merge | done | 44 export subpaths (36 port + 8 backseat temp); all 11 union peers `peerDependenciesMeta.optional` incl. `@eristack/data-grid` |
| 4b Backseat temp | done | rbac/abac/pbac/jwt-auth `./backseat` + `./backseat/store` exported on group |
| 5 Repo-wide rewrite | done | Codemod `--write` → **654 replacements, 187 files** + manual site/recipes/peers/prose |
| 6 Checks tooling | done | `peers.mjs --write-baseline` (17 keys); opinion/drizzle optional `@eristack/access` peer meta |
| 7 Changeset | done | `.changeset/access-initial.md` |
| 8 Install + sync + check | done | `pnpm install`; `pnpm sync`; `pnpm check` → exit **0** (tail below) |
| 9 `group-recipe.md` gotcha | done | access Nest tsconfig + peer/workspace subpath rule + data-grid cycle |

### Cross-member imports (FACT)

`rg 'from ["'\'']@eristack/(rbac|abac|pbac|jwt-auth|oauth|api-key)' packages/groups/access/src` → **0**. No internal relative rewrites were required in member source.

### External peer union (FACT)

Merged **11** peers (all optional): `@nestjs/common`, `@nestjs/core`, `drizzle-orm`, `express`, `react`, `@eristack/backseat`, `@eristack/entity-id`, `@eristack/data-grid`, `@tanstack/react-form`, `@tanstack/react-query`, `zod`. Runtime deps: `jose`, `@noble/hashes`.

### Final `pnpm check` tail (FACT)

```
  ✓ recipe trigger overlap (0.1s)
  ✓ planning backlog (0.0s)
  ✓ peer lint (0.1s)
  ✓ mapping table (0.0s)
  ✓ turbo build typecheck test (affected) (53.3s)
  ✓ build every package (cache hits) (0.4s)
  ✓ export maps resolve to dist (0.1s)
  ✓ size budget (0.0s)
  ✓ ticket.yaml subscriptions (0.1s)
  ✓ drizzle integration suites covered (0.0s)

✓ check passed
```

### Mapping acceptance (FACT)

```
node tooling/checks/mapping.mjs --new --group access
mapping: OK — 266 rows, 265 current exports across 50 packages
```

### Changed files count (FACT)

`git status --short | wc -l` → **444**

### Codemod `--write` outside `packages/groups/access` (FACT)

**187 files** total (command stderr); **~115** non-access paths in `git status` (excl. moves/deletes under `packages/groups/access` and deleted `packages/service/*` metadata). Sample (10):

1. `README.md`
2. `AGENTS.md` (later refreshed by `pnpm sync`)
3. `package.json`
4. `apps/web/src/lib/site.ts` (manual: one `access` slug)
5. `packages/ai/ai-knowledge/knowledge/recipes.yaml` (manual `packages[].name` → `@eristack/access`)
6. `packages/ai/ai-knowledge/knowledge/package-relationships.md`
7. `packages/infrastructure/backseat/tests/domain-error-map.test.ts` (relative `groups/access/src` imports — avoids access↔backseat cycle)
8. `packages/service/data-grid/tests/assignment-scope.test.ts` (relative import — avoids access↔data-grid cycle)
9. `packages/service/opinion/package.json`
10. `packages/groups/drizzle/package.json`

### Intentional remaining old npm names (FACT: `rg`)

| Location | Why kept |
| --- | --- |
| `packages/groups/access/CHANGELOG.md` | Names superseded npm packages |
| `.changeset/access-initial.md` | Release note |
| `planning/reorg/mapping.yaml` | Historical `old` column |
| `packages/groups/access/src/jwt-auth/**` | `@deprecated` JSDoc still cites old `@eristack/jwt-auth/session-grid` path |
| `packages/ai/ai-knowledge/src/generated/catalog.ts` | Skill description prose (legacy names in blurbs; sync from skills) |
| `apps/web/src/lib/get-started-content.ts`, `ecosystem-content.ts` | Prose not fully rewritten (non-quoted); follow-up optional |
| `planning/`, `archive/`, `tooling/reorg/codemod.selftest.mjs` | Read-only / fixtures |

## Pending 4b

| Package | Temporary subpaths | Source dir |
| --- | --- | --- |
| `@eristack/access` | `./rbac/backseat`, `./rbac/backseat/store` | `packages/groups/access/src/rbac/backseat/` |
| `@eristack/access` | `./abac/backseat`, `./abac/backseat/store` | `packages/groups/access/src/abac/backseat/` |
| `@eristack/access` | `./pbac/backseat`, `./pbac/backseat/store` | `packages/groups/access/src/pbac/backseat/` |
| `@eristack/access` | `./jwt-auth/backseat`, `./jwt-auth/backseat/store` | `packages/groups/access/src/jwt-auth/backseat/` |

Final mapping target (unchanged): `@eristack/backseat/modules/<member>` (+ `/store`).

## Decisions needed

1. **Peer package name (FACT):** Downstream `peerDependencies` use `@eristack/access` (not `@eristack/access/pbac` etc.) because pnpm cannot `workspace:*` resolve subpath package names. Imports stay `@eristack/access/<member>/…`.
2. **Site catalog (FACT):** Six slugs (`jwt-auth`, `oauth`, `rbac`, `abac`, `pbac`, `api-key`) → single `slug: "access"`; member docs under `docs/<member>/`.
3. **`recipes.yaml` (FACT):** `packages[].name` must be `@eristack/access` (codemod had wrongly set `@eristack/access/jwt-auth`); load ids `@eristack/access#<skill>`.
4. **Build cycles (FACT):** `data-grid` test + `backseat` domain-error test use relative `groups/access/src/…` imports instead of `@eristack/access` workspace devDeps to avoid turbo build cycles with `@eristack/data-grid`.
5. **jwt-auth `./session-grid` (FACT):** Subpath ported unchanged; `@eristack/data-grid` remains optional peer only (not a group member).

## Blockers

(None at handoff — `pnpm check` exit 0.)

## Done means

- [x] `pnpm check` exit 0
- [x] `node tooling/checks/mapping.mjs --new --group access` exit 0
- [x] No tracked files under old member package dirs
- [x] `packages/groups/access/dist/` satisfies exports
- [x] `group-recipe.md` gotcha appended for access