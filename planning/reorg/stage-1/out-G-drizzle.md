# G output — `@eristack/drizzle` group

## Step status

| Step | Status | Evidence |
| --- | --- | --- |
| 1 Codemod | done | `node tooling/reorg/codemod.selftest.mjs` → `codemod.selftest: OK` |
| 2 Move (`git mv`) | done | `git ls-files packages/infrastructure/{drizzle,drizzle-kit-helpers}` → `0` |
| 3 Intra-package tests | done | `tests/kit-helpers/config.test.ts` → `../../src/kit-helpers/index.js` |
| 4 `package.json` merge | done | Name `@eristack/drizzle` **0.1.1**; exports `.`, `./schema`, `./kit-helpers`; peers on doc-number/epoch/jwt-auth/rbac unchanged |
| 5 Repo-wide rewrite | done | Codemod `--write` → **32 replacements, 23 files** + manual recipes/site/README/skills prose |
| 6 Checks tooling | done | `peers-baseline.json` +1 key `b\|@eristack/drizzle\|drizzle-orm` (`drizzle-orm` optional meta) |
| 7 Changeset | done | `.changeset/drizzle-kit-helpers-merge.md` (`patch` on `@eristack/drizzle`) |
| 8 Install + sync + check | done | `pnpm install`; `pnpm sync`; `pnpm check` → exit **0** |
| 9 `group-recipe.md` gotcha | done | `unchanged` npm name + root export exception |

### Final `pnpm check` tail (FACT)

```
  ✓ turbo build typecheck test (affected) (47.8s)
  ✓ build every package (cache hits) (0.3s)
  ✓ export maps resolve to dist (0.2s)
  ✓ peer lint (0.1s)
  ✓ mapping table (0.0s)
  ✓ size budget (0.0s)
  ✓ ticket.yaml subscriptions (0.1s)
  ✓ drizzle integration suites covered (0.0s)

✓ check passed
```

### Mapping acceptance (FACT)

```
node tooling/checks/mapping.mjs --new --group drizzle
mapping: OK — 266 rows, 265 current exports across 66 packages
```

### Changed files count (FACT)

`git status --short | wc -l` → **60**

### Codemod `--write` outside `packages/groups/drizzle` (FACT)

**23 files**, **32 replacements**. Sample (10):

1. `README.md`
2. `packages/ai/ai-knowledge/knowledge/recipes.yaml` (manual `packages[].name` merge)
3. `packages/ai/ai-knowledge/knowledge/package-relationships.md`
4. `packages/ai/ai-knowledge/docs/package-relationships.md`
5. `packages/ai/ai-knowledge/knowledge/app-wiring.md`
6. `packages/ai/ai-knowledge/docs/drizzle-app-database.md`
7. `packages/ai/ai-knowledge/skills/drizzle-app-database/SKILL.md`
8. `packages/infrastructure/vercel-adapters/docs/index.md`
9. `apps/web/src/lib/site.ts` (manual: removed `drizzle-kit-helpers` slug; `directory` → `packages/groups/drizzle`)
10. `packages/ai/ai-knowledge/src/generated/catalog.ts` (superseded by `pnpm sync`)

### Intentional remaining `@eristack/drizzle-kit-helpers` prose (FACT: `rg`)

| Location | Why kept |
| --- | --- |
| `.changeset/drizzle-kit-helpers-merge.md` | Release note names superseded package |
| `planning/reorg/mapping.yaml` | Historical `old` column |
| `planning/`, `archive/`, `planning/ideas.md` | Read-only recon |

## Pending 4b

(none)

## Decisions needed

1. **Root exports exception (FACT):** Per planner special case, `@eristack/drizzle` keeps `.` and `./schema` (and `main`/`module`/`types`) rather than group-recipe “no root barrel”; only `kit-helpers` lives under `src/kit-helpers/`.
2. **`drizzle-orm` optional meta (FACT):** After adding `./kit-helpers`, peer lint required `peerDependenciesMeta.drizzle-orm.optional: true` (rule b — not used on kit-helpers subpath). Baseline key `b|@eristack/drizzle|drizzle-orm` added. doc-number / epoch / jwt-auth / rbac peer ranges unchanged.
3. **`apps/web` slug (FACT):** Removed separate `drizzle-kit-helpers` catalog entry; kit helpers documented on the single `drizzle` slug (`66` packages after sync).

## Blockers

(None.)