# G output — `@eristack/files` group

## Step status

| Step | Status | Evidence |
| --- | --- | --- |
| 1 Codemod | done | `node tooling/reorg/codemod.selftest.mjs` → `codemod.selftest: OK` |
| 2 Move (`git mv`) | done | `git ls-files packages/service/{file-manager,pdf-render,spreadsheet-render}` → `0` |
| 3 Intra-package tests | done | `../src/` → `../../src/<member>/` in `tests/*/` |
| 4 `package.json` merge | done | 14 export subpaths; `@eristack/entity-id` optional in `peerDependenciesMeta` |
| 4b Backseat temp | done | `src/file-manager/backseat` ported; exports `./file-manager/backseat` + `/store` |
| 5 Repo-wide rewrite | done | Codemod `--write` → **165 replacements, 63 files** + manual recipes/site/recipe prose |
| 6 Checks tooling | done | `peers-baseline.json` removed `b\|@eristack/file-manager\|@eristack/entity-id`; `mapping.mjs` + `codemod.mjs` backseat-adapter tolerance |
| 7 Changeset | done | `.changeset/files-initial.md` |
| 8 Install + sync + check | done | `pnpm install`; `pnpm sync`; `pnpm check` → exit **0** |
| 9 `group-recipe.md` gotchas | done | backseat codemod + mapping temporary export bullets |

### Final `pnpm check` tail (FACT)

```
  ✓ turbo build typecheck test (affected) (13.0s)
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
node tooling/checks/mapping.mjs --new --group files
mapping: OK — 266 rows, 265 current exports across 67 packages
```

### Changed files count (FACT)

`git status --short | wc -l` → **163**

### Codemod `--write` outside `packages/groups/files` (FACT)

**63 files**, **165 replacements**. Sample (10):

1. `README.md`
2. `apps/web/src/lib/site.ts` (manual merge: one `files` slug replaced three)
3. `apps/web/src/lib/get-started-content.ts`
4. `apps/web/src/lib/ecosystem-content.ts`
5. `packages/ai/ai-knowledge/knowledge/recipes.yaml` (manual `packages[].name` + rationale prose)
6. `packages/ai/ai-knowledge/knowledge/package-relationships.md`
7. `packages/ai/ai-knowledge/docs/package-relationships.md`
8. `packages/groups/messaging/docs/comms/index.md`
9. `packages/primitive/checksum/docs/index.md`
10. `packages/ui/spreadsheet-operator/docs/index.md`

### Intentional remaining `@eristack/file-manager` / `pdf-render` / `spreadsheet-render` prose (FACT: `rg`)

| Location | Why kept |
| --- | --- |
| `packages/groups/files/CHANGELOG.md` | Names superseded npm packages |
| `.changeset/files-initial.md` | Release note |
| `planning/reorg/mapping.yaml` | Historical `old` column |
| `planning/`, `archive/` | Read-only recon |

## Pending 4b

| Package | Temporary subpaths | Source dir |
| --- | --- | --- |
| `@eristack/files` | `./file-manager/backseat`, `./file-manager/backseat/store` | `packages/groups/files/src/file-manager/backseat/` (incl. `store/`) |

Final mapping target (unchanged in `mapping.yaml`): `@eristack/backseat/modules/file-manager` (+ `/store`).

## Decisions needed

1. **`mapping.mjs` backseat rows (INFERENCE):** Structural check treats `backseat-adapter` `old` as satisfied when the temporary group export exists; temporary exports are excluded from “must have mapping row”. Confirm before other groups with backseat adapters land.
2. **`codemod.mjs` (FACT):** `backseat-adapter` rows rewrite to `@eristack/<group>/<member>/backseat…`, not mapping `new` under `@eristack/backseat/modules/…`.
3. **`apps/web` slug (FACT):** Replaced slugs `file-manager`, `pdf-render`, `spreadsheet-render` with single slug `files` (`directory: packages/groups/files`).
4. **`tsconfig.json` (FACT):** Group package needs `jsx: react-jsx` and `lib: ["ES2022","DOM"]` for `file-manager/react` (same as former standalone package).

## Blockers

(None.)