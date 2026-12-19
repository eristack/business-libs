# G output — `@eristack/business` group

## Step status

| Step | Status | Evidence |
| --- | --- | --- |
| 1 Codemod | done | `node tooling/reorg/codemod.selftest.mjs` → `codemod.selftest: OK` |
| 2 Move (`git mv`) | done | Ten members → `packages/groups/business/src/{member}`; `git ls-files` on old capability/service dirs → **0** tracked files |
| 2b Drop backseat | done | Removed `src/backseat`, `docs/backseat.md`, `_meta.json` adapter sections for **financial-ledger**, **stock-movement**, **valuations** |
| 3 Intra-package imports | done | Tests `../../src/<member>/`; HCL consumers use relative paths to `hash-chained-ledger` in `src/` |
| 4 `package.json` merge | done | **37** export subpaths; `decimal.js` dependency; optional peers per `peers.mjs` (incl. money, drizzle test harness, `better-sqlite3`) |
| 5 Repo-wide rewrite | done | Codemod `--write` → **739 replacements, 213 files** + manual recipes/site/product-profiles/ai-knowledge/agensi prose |
| 6 Checks tooling | done | `peers-baseline.json` updated (`a\|@eristack/backseat\|@eristack/business`, `c\|groups\|access,backseat,runtime`); drizzle/ui/backseat peers → `@eristack/business` root only |
| 7 Changeset | done | `.changeset/business-initial.md` |
| 8 Install + sync + check | done | `pnpm install`; `pnpm sync`; `pnpm check` → exit **0** |
| 9 `group-recipe.md` gotchas | — | No new gotcha appended (followed existing object `entry` map + backseat-adapter pattern) |

### Final `pnpm check` tail (FACT)

```
  ✓ peer lint (0.2s)
  ✓ mapping table (0.0s)
  ✓ turbo build typecheck test (affected) (24.9s)
  ✓ build every package (cache hits) (0.3s)
  ✓ export maps resolve to dist (0.1s)
  ✓ size budget (0.0s)
  ✓ ticket.yaml subscriptions (0.1s)
  ✓ drizzle integration suites covered (0.0s)

✓ check passed
```

### Mapping acceptance (FACT)

```
node tooling/checks/mapping.mjs --new --group business
mapping: OK — 266 rows, 265 current exports across 33 packages
```

### `pnpm install --frozen-lockfile` (FACT)

Exit **0**; output ended with `Lockfile is up to date` / `Already up to date` — **no** `doesn't match` line.

### Changed files count (FACT)

`git status --short | wc -l` → **504**

### Codemod `--write` outside `packages/groups/business` (FACT)

**213 files**, **739 replacements**. Sample (10):

1. `README.md`
2. `apps/web/src/lib/site.ts`
3. `packages/groups/drizzle/src/schema/spine.ts`
4. `packages/groups/ui/src/line-grid/use-line-grid-recalc.ts`
5. `packages/ai/ai-knowledge/knowledge/package-relationships.md`
6. `packages/infrastructure/backseat/src/seeds/horizon-document-spine.ts`
7. `tooling/test-harness/README.md`
8. `packages/primitive/uom/skills/uom-core/SKILL.md`
9. `packages/groups/access/docs/jwt-auth/getting-started.md`
10. `packages/groups/runtime/docs/outbox/index.md`

### Intentional remaining old npm names (FACT: `rg`)

| Location | Why kept |
| --- | --- |
| `packages/groups/business/CHANGELOG.md` | Names superseded packages |
| `.changeset/business-initial.md` | Release note |
| `tooling/reorg/codemod.selftest.mjs` | Fixtures |
| `planning/reorg/mapping.yaml` | Historical `old` column |
| GitHub links / `sources` paths in skills pointing at old directory strings | Human follow-up; not TS specifiers |
| `archive/`, `planning/` | Read-only / recon |

## Pending 4b

| Member | Temporary group exports | Source dir |
| --- | --- | --- |
| doc-number | `./doc-number/backseat`, `./doc-number/backseat/store` | `src/doc-number/backseat/` |
| qups | `./qups/backseat`, `./qups/backseat/store` | `src/qups/backseat/` |
| hash-chained-ledger | `./hash-chained-ledger/backseat`, `./hash-chained-ledger/backseat/store` | `src/hash-chained-ledger/backseat/` |

Final targets remain `@eristack/backseat/modules/<member>[/store]` per `mapping.yaml` (`status: backseat-adapter`).

## Decisions needed

1. **Site catalog (INFERENCE):** Replaced ten business slugs with single `slug: "business"`; member docs at `/docs/business/<member>/*` via group `docs/<member>/`.
2. **Backseat peer vs turbo (FACT):** Optional peer `@eristack/business` on `@eristack/backseat` is **not** declared — `pnpm` tried npm 404 when it was a peer without a matching published package; dynamic seed import baselined as `a|@eristack/backseat|@eristack/business`. No `workspace:*` devDep on backseat → business (avoids turbo cycle with business → backseat devDep).
3. **Product profile suppression (FACT):** `DOCUMENT_LINES_SUPPRESSED_*` now keys off `@eristack/business` skills (`stock-movement-core`, etc.) instead of subpath package names.
4. **`upgrading.md` matrix (INFERENCE):** Rows for dropped ledger backseat adapters still prose in ai-knowledge; valuations §3.7 import uses `@eristack/business/valuations/backseat` but that subpath was **dropped** — doc trim in a follow-up.

## Blockers

(None at handoff — `pnpm check` exit 0.)

## Done means

- [x] `pnpm check` exit 0
- [x] `node tooling/checks/mapping.mjs --new --group business` exit 0
- [x] No tracked files under old member package dirs
- [x] `packages/groups/business/dist/` satisfies `exports`
- [x] `pnpm install --frozen-lockfile` clean