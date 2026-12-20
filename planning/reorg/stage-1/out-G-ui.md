# G output — `@eristack/ui` group

## Step status

| Step | Status | Evidence |
| --- | --- | --- |
| 1 Codemod | done | `node tooling/reorg/codemod.selftest.mjs` → `codemod.selftest: OK` |
| 2 Move (`git mv`) | done | `git ls-files packages/ui/*` → `0`; `git mv` 12 members → `packages/groups/ui/src|tests|docs/<member>`; skills → `packages/groups/ui/skills/<skill>/` (names unchanged) |
| 3 Tests | done | `tests/<member>/` → `../../src/<member>/` (95 tests pass) |
| 4 `package.json` merge | done | `@eristack/ui` `0.1.0`; 17 export subpaths incl. `./design-system/tokens.css`; union external peers; optional `peerDependenciesMeta` |
| 5 Repo-wide rewrite | done | Codemod `--write` → **465 replacements, 81 files** + manual recipes/site/root/knowledge prose |
| 6 Checks tooling | done | `peers-baseline.json` regenerated (stale 12-member keys removed) |
| 7 Changeset | done | `.changeset/ui-initial.md` (`patch` on `@eristack/ui`) |
| 8 Install + sync + check | done | `pnpm install`; `pnpm sync`; `pnpm check` → exit **0** (after `rm -rf apps/web/.next` ENOTEMPTY flake) |
| 9 `group-recipe.md` gotcha | done | UI jsx/DOM tsconfig, tokens.css, site slug, recipes package name |

### Intra-group source imports (FACT)

No `@eristack/<ui-member>` runtime imports existed in member `src/` — only `@eristack/qups`, `@eristack/money/react`. Internal ui peers dropped from merged `package.json` / `tsup` `external`.

### Final `pnpm check` tail (FACT)

```
  ✓ turbo build typecheck test (affected) (39.0s)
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
node tooling/checks/mapping.mjs --new --group ui
mapping: OK — 266 rows, 265 current exports across 55 packages
```

### Changed files count (FACT)

`git status --short | wc -l` → **291**

### Codemod `--write` outside `packages/groups/ui` (FACT)

**81 files**, **465 replacements**. Sample (10):

1. `README.md`
2. `AGENTS.md` (later superseded by `pnpm sync`)
3. `package.json` (root devDependencies — manual intent.skills merge)
4. `apps/web/src/lib/site.ts` (manual: one `ui` slug)
5. `packages/ai/ai-knowledge/knowledge/recipes.yaml` (manual `packages[].name` → `@eristack/ui`)
6. `packages/ai/ai-knowledge/knowledge/ui-package-stack.md`
7. `packages/ai/ai-knowledge/knowledge/upgrading.md`
8. `packages/ai/ai-knowledge/knowledge/package-relationships.md`
9. `packages/primitive/money/docs/react.md`
10. `packages/registries/id-wilayah/docs/getting-started.md`

### Intentional remaining old npm names (FACT: `rg`)

| Location | Why kept |
| --- | --- |
| `packages/groups/ui/CHANGELOG.md` | Names superseded packages |
| `.changeset/ui-initial.md` | Release note |
| `packages/groups/ui/tests/feedback/core.test.ts` | `describe("@eristack/feedback core")` label only |
| `packages/ai/ai-knowledge/src/generated/catalog.ts` | Skill blurbs cite legacy package in description text (synced from skills) |
| `planning/reorg/mapping.yaml` | Historical `old` column |
| `tooling/reorg/codemod.selftest.mjs` | Fixtures |

## Pending 4b

(none)

## Decisions needed

1. **Site catalog (FACT):** Replaced 12 UI slugs with single `slug: "ui"` per group-recipe; member docs live under `docs/<member>/` inside the group package.
2. **All subpath peers optional (FACT):** `react`, `tailwindcss`, `@tanstack/*`, and spine peers marked `peerDependenciesMeta.optional` — rule b (no subpath uses every peer). Baseline rewritten via `--write-baseline`.
3. **tsup object entries (FACT):** Used payments-style `entry` map so `dist/<member>/…` matches `exports` (17 entries).
4. **Member doc pages on web (INFERENCE):** Top-level nav is group `ui` only; deep links to per-member doc sections may need a follow-up if product wants former per-slug marketing URLs.

## Blockers

(None after clearing `apps/web/.next` for transient `ENOTEMPTY` on `pnpm check`.)

## Done means

- [x] `pnpm check` exit 0
- [x] `node tooling/checks/mapping.mjs --new --group ui` exit 0
- [x] No tracked files under old `packages/ui/<member>/` metadata
- [x] `packages/groups/ui/dist/` satisfies exports (incl. `tokens.css` source path)
- [x] `group-recipe.md` gotcha appended