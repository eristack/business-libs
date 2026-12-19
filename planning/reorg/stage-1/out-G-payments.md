# G output — `@eristack/payments` group

## Step status

| Step | Status | Evidence |
| --- | --- | --- |
| 1 Codemod | done | `node tooling/reorg/codemod.selftest.mjs` → `codemod.selftest: OK` |
| 2 Move (`git mv`) | done | `git ls-files packages/service/payment-manager` → `0`; `rm -rf` removed untracked leftovers |
| 2b Drop backseat | done | Removed `src/payment-manager/backseat`, `tests/backseat.test.ts`, `docs/payment-manager/backseat.md`; no `./backseat` export; `@eristack/backseat` peer/devDeps removed |
| 3 Intra-package tests | done | `../src/` → `../../src/payment-manager/` in `tests/payment-manager/` |
| 4 `package.json` merge | done | 11 export subpaths under `./payment-manager[/*]`; `@eristack/entity-id` optional in `peerDependenciesMeta` |
| 5 Repo-wide rewrite | done | Codemod `--write` → **43 replacements, 23 files** + manual recipes/site/doc-link pass |
| 6 Checks tooling | done | `peers-baseline.json` removed `b\|@eristack/payment-manager\|@eristack/entity-id`; `mapping.mjs` dropped-row tolerance |
| 7 Changeset | done | `.changeset/payments-initial.md` |
| 8 Install + sync + check | done | `pnpm install`; `pnpm sync`; `pnpm check` → exit **0** |
| 9 `group-recipe.md` gotchas | done | tsup object `entry` + mapping dropped tolerance bullets |

### Final `pnpm check` tail (FACT)

```
  ✓ turbo build typecheck test (affected) (1.8s)
  ✓ build every package (cache hits) (0.3s)
  ✓ export maps resolve to dist (0.1s)
  ✓ peer lint (0.2s)
  ✓ mapping table (0.0s)

✓ check passed
```

### Mapping acceptance (FACT)

```
node tooling/checks/mapping.mjs --new --group payments
mapping: OK — 266 rows, 265 current exports across 69 packages
```

### Changed files count (FACT)

`git status --short | wc -l` → **92**

### Codemod `--write` outside `packages/groups/payments` (FACT)

**23 files**, **43 replacements**. Sample (10):

1. `README.md`
2. `apps/web/src/lib/site.ts`
3. `apps/web/src/lib/get-started-content.ts` (manual follow-up after codemod)
4. `apps/web/src/lib/ecosystem-content.ts` (manual follow-up)
5. `packages/ai/ai-knowledge/knowledge/recipes.yaml` (manual `packages[].name` + rationale)
6. `packages/ai/ai-knowledge/knowledge/package-relationships.md`
7. `packages/ai/ai-knowledge/docs/package-relationships.md`
8. `packages/groups/messaging/docs/comms/index.md`
9. `packages/primitive/payment-instrument/docs/index.md`
10. `packages/service/outbox/docs/index.md`

### Intentional remaining `@eristack/payment-manager` prose (FACT: `rg`)

| Location | Why kept |
| --- | --- |
| `packages/groups/payments/CHANGELOG.md` | Names superseded npm package |
| `.changeset/payments-initial.md` | Release note |
| `packages/groups/payments/docs/index.md` | Documents dropped `/backseat` |
| `planning/reorg/mapping.yaml` | Historical `old` column |
| `planning/`, `archive/` | Read-only recon |

## Pending 4b

(None — `payment-manager` had only a **dropped** backseat row, not `backseat-adapter`.)

## Decisions needed

1. **Branch name (FACT):** Work order cited `mikevar/dev`; actual branch was `mikevar/reorg` (`git branch --show-current`). No branch switch performed.
2. **`mapping.mjs` dropped rows (INFERENCE):** Extended check (1) so `status: dropped` does not require `old` to remain a current export after source deletion. Confirm for ledger/valuations/stock-movement ports.
3. **`apps/web/src/lib/site.ts` (INFERENCE):** Replaced slug `payment-manager` with `payments` (folder name); docs at `/docs/payments` and member pages under `/docs/payments/payment-manager/*`.
4. **tsup `entry` shape (FACT):** Array entries produced `dist/index.js` + `dist/stripe/` instead of `dist/payment-manager/…`; object entry map fixed alignment with `exports` + `tsc` declarations.

## Blockers

(None.)