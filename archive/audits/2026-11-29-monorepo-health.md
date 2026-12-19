# Monorepo health — refactor, prune, normalize, simplify

**Date:** 2026-11-29  
**Scope:** `packages/` (72 `package.json`), `examples/`, `apps/`, `scripts/`, agent surfaces (`AGENTS.md`, skills, recipes, knowledge).  
**Status:** point-in-time snapshot. Does not change `roadmap/`, package APIs, or the brainstorm naming queue.  
**Prior snapshot:** [executive-summary.md](./executive-summary.md) (2026-08-27) and [improvement-backlog.md](./improvement-backlog.md). Sprints A–E in that backlog are closed (Drizzle integration tests, `loadPlan` canonical skills, publish checks, horizon-a, `/testing` subpaths, Backseat register helpers). Do not re-open those rows.

This file is the current audit. Grades below replace the August letter grades for planning.

**Landed in code after this snapshot:** R1, R2 (`internal/tsup-config.mjs`; CLI bundles that need a shebang stay as `defineConfig` arrays), R3 (CI fails if an `intent.skills` package is missing `workspace:*` in root devDependencies), R4, R5, R6 (ledger facade skills point at hash-chained-ledger), P1, P5 (done tickets in `tickets/archive/`, `as_of` must be at least the newest ticket date), AI-1, AI-2 (`pnpm eristack sync agent`), Q1, Q2, Q4, Perf-1, Perf-2. Perf-3 measured and left: `tsc -p tsconfig.build.json` emits `.d.ts`; turbo `typecheck` is `tsc --noEmit`. P2 WIP folders are gone: new-web was already shipped; react-domain-fields is `@eristack/form-ui` plus `money/react/fields`; package-compose phase 0–1 is the address/iso-3166 recipe and the qups sibling table. P4 did not merge the deep money/timestamp guides (about 4,900 lines of API). Indexes now point agents at getting-started, and the 10-line `react-fields.md` stub was folded into `docs/react.md`.

---

## Method

Counted on this tree (source files only; `node_modules` / `dist` excluded from file counts):

| Signal | Count |
| --- | ---: |
| Packages under `packages/` | 72 |
| Package doc pages (`docs/*.md`) | 388 |
| Intent skills (`SKILL.md`) | 133 |
| Test files (`*.test.ts` / `*.test.tsx`) in packages, examples, internal | 206 |
| `drizzle.integration.test.ts` | 17 |
| Examples | 6 (`express`, `nestjs`, `react`, `horizon-a`, `erp-spine`, `node-bump`) |
| Root `scripts/` | 23 |
| Repo-root tickets | 59 |
| `AGENTS.md` | 548 lines |
| `knowledge/recipes.yaml` | 2,024 lines |
| Generated `catalog.ts` / `recipes.ts` | 1,654 / 2,500 lines |
| Canonical `knowledge/*.md` | 20 (each mirrored under `docs/`) |
| `tsup.config.ts` | 72 |
| `vitest.config.ts` | 73 |
| Packages with zero tests | 0 |
| Skills whose `library_version` ≠ `package.json` `version` | **61 / 133** |
| Identical vitest configs (largest clone set) | 27 |
| Identical tsup configs (largest clone set) | 9 |

CI vocabulary is `@eristack/ai-dev` (`ci.yml`: PR `pnpm eristack ci --base origin/main`, main `pnpm eristack ci --full`, turbo cache, 15-minute job). Release is a **separate** workflow on the same `main` push (`release.yml`: build `./packages/**`, `exports:check`, `publish:check`, Changesets version-or-publish, 20-minute job). `version-packages` already runs `changeset version && pnpm knowledge:sync && pnpm install --lockfile-only`.

---

## Overall

| Dimension | Grade | Why |
| --- | --- | --- |
| Library cores | **A−** | String-first money/timestamp/qups, Drizzle stores covered by integration tests, memory factories blocked on package roots (`check-memory-root-exports.mjs`, empty allowlist). |
| Package boundaries | **B+** | Layer folders are real. A few packages are thin domain facades over hash-chained-ledger (correct) and a few UI packages are still stubs (filter-builder). |
| Agent surfaces | **C+** | Recipes, `loadPlan`, and one-canonical-guide rules work. **61 skills advertise the wrong version.** `AGENTS.md` injects the full skill catalog into every agent turn. Money (25 pages) and timestamp (18) still dwarf the “≤3 files” target. |
| Delivery | **B** | Affected PR CI and a single turbo graph on main are in place. Version Packages PRs still fight `catalog.ts`. Release does not wait for CI. `apps/old-web` is still a workspace member. |

---

## Already in good shape

Leave these alone unless a measured regression appears.

- Design targets: core vs adapter, Drizzle production stores, `/testing` for memory.
- Drift gates: lockfile, changesets (one package per file; no minor on a `0.x` line that would break `^0.x.0` peers), publish deps, exports, skills, knowledge mirror, docs nav, tickets, debottleneck, agents-intent sync.
- Examples that show the spine (`horizon-a`, express, nest, react) and build in the `pr` profile.
- `apps/old-web` scripts renamed `*:archived` so turbo does not build it.
- Features layer is an intentional empty folder plus `packages/features/README.md` (`roadmap/features.md`).

---

## Refactor

High-leverage structural changes. None of these require merging domain packages.

| ID | Change | Why | Effort |
| --- | --- | --- | --- |
| **R1** | Shared Vitest preset for the 27 identical configs (`test.include: tests/**/*.test.ts`). Packages with aliases (horizon-a dist maps, React) keep a local file that spreads the preset. | 73 config files, most of them clones. A preset is one place to add coverage or pool options. | S |
| **R2** | `defineEristackPackage({ entries, external })` helper used by `tsup.config.ts`. Keep per-package entry lists (money has nine). | 72 tsup files repeat `format`, `dts: false`, `sourcemap`, `clean`, and the same Drizzle/Express/Nest externals. | M |
| **R3** | Generate root `devDependencies` workspace pins from `packages/*/*/package.json` (`intent` needs them). Hand-editing 76 devDeps to add a package is the current ritual (`pnpm lockfile:sync` + `intent install --map`). | Adding a package touches root `package.json`, which matches `FULL_CI_PATTERNS` and forces a full CI run. | M |
| **R4** | Stop embedding `library_version` in skill frontmatter. `knowledge:sync` should stamp the catalog from `package.json`. | 61 skills are stale (`@eristack/ai-dev` skill says `0.0.0`, package is `0.1.8`; doc-number skills say `0.0.0`, package is `0.3.6`; ai-knowledge skills cluster at `0.1.1` / `0.1.3` vs `0.1.27`). Agents treat frontmatter as truth. Hand-bumping 133 files on every Version Packages PR will not happen. | S |
| **R5** | Make `catalog.generatedAt` content-addressed (omit it, or set it only when package rows change). | Version Packages PRs conflict with `main` on `packages/ai/ai-knowledge/src/generated/catalog.ts` because sync rewrites the timestamp and the version rows. The November 2026 `changeset-release/main` conflict was this file. | S |
| **R6** | Ledger facades stay separate packages. Collapse **docs and adapter skills** that only say “re-export `createHashChainedLedgerTables`” into one sentence plus the hash-chained-ledger getting-started. | `stock-movement/drizzle` and `financial-ledger/drizzle` are re-exports. Duplicating the store contract in four skills trains agents to import the facade and the primitive. | S |

Do not merge `@eristack/stock-movement` into hash-chained-ledger. The facade is the domain API (location, lot). The waste is the copied explanation.

---

## Pruning

| ID | Remove or archive | Why | Risk |
| --- | --- | --- | --- |
| **P1** | Take `apps/old-web` out of `pnpm-workspace.yaml` (`apps/*` currently includes it). Keep the folder, or move it outside the workspace. | Lockfile still has `apps/old-web`. Install links an archived Next app (on this machine the tree is ~1.4GB with its `node_modules`; source is ~129 ts/tsx/md files). Turbo already skips it via `:archived` scripts. | Local `pnpm install` from that folder stops working until someone opts in. |
| **P2** | Delete or promote leftover WIP: `_ai-docs/wip/new-web`, `_ai-docs/wip/react-domain-fields`, `_ai-docs/wip/package-compose-audit`. | WIP contract is delete after promote. `new-web` describes a move that already happened. Compose notes belong in `knowledge/package-relationships.md` if they are still true. | Lose scratch that was never promoted. Skim before delete. |
| **P3** | Shrink the generated Intent block in `AGENTS.md` to `id` + one line + load command. Full skill bodies stay in `skills/`. | 548 lines are injected into every agent turn in this repo (workspace rule includes `AGENTS.md`). Most turns do not need all 133 descriptions. `pnpm dlx @tanstack/intent load …` remains the read path. | Agents that never run `load` lose the long description. The one-line `for:` text has to stay accurate. |
| **P4** | Fold money and timestamp doc sets down to getting-started + one wiring page + changelog-worthy deltas. | 25 and 18 markdown files. Cross-cutting policy already says one canonical guide. Extra pages are how agents wander. | Site nav and deep links. Do it as a docs changeset, with redirects in `_meta.json`. |
| **P5** | Closed tickets: keep `tickets/triage.yaml` as the index; move `done` markdown out of the default tree (e.g. `tickets/archive/`) once triage marks them done. | 59 ticket files. Agents open the wrong historical plan (this session started from an old suggestion file that was already shipped). | Links from triage `file:` fields must move with the file. |
| **P6** | `packages/features/` stays empty. Do not delete the layer marker. | `roadmap/features.md` and CI `check-features-layer` depend on the placeholder. | — |

`redesign/` is a finished stabilization program (phases 0–3 exited). Leave it. It is the audit trail, not live execution. New findings go here, then into `roadmap/` only when a human promotes them.

---

## Normalization

| ID | Norm | Today |
| --- | --- | --- |
| **N1** | Skill version **is** `package.json` `version` (R4). CI fails when frontmatter disagrees, until frontmatter is removed. | 61 mismatches. `knowledge:check` does not compare them. |
| **N2** | Changesets on this repo stay **patch on the current `0.x` minor** unless a human schedules a peer-range cohort. `@eristack/local-monorepo-versioning` is for consumer apps, not for publishing `@eristack/*`. | The check already enforces this (`check-changesets.mjs`). Agents still propose `minor` and burn a CI cycle (multitab search cache, November 2026). Put the rule in the multitab-sized skill snippet agents actually load: `dev-conventions` already has it — the failure mode is skipping that skill. |
| **N3** | One Drizzle store vocabulary in adapter docs: `createXTables(dialect)` + `createDrizzleXStore({ db, tables })`. Facades re-export; they do not rename. | Hash-chained-ledger, epoch, idempotency, jwt-auth, doc-number each invented the pair. New packages should copy that pair, not a third name. |
| **N4** | Package `description` is the catalog sentence. Stubs say **stub** until the behavior exists. | `@eristack/filter-builder` description is still “Stub filter chip bar…”. That is honest. Shipping more UI chrome at the same stub depth (presentational shell, no state) is fine; describing a stub as a filter engine is not. |
| **N5** | HTTP errors stay on the canonical envelope (`knowledge/http-errors.md`: `CONFLICT_VERSION`, `POLICY_DENIED`, `BUSINESS_POLICY_DENIED`, `STALE_EPOCH`). New services throw those codes. | The August gap is closed. The remaining drift is any new package that returns a bare `{ error: string }`. |
| **N6** | `library_version: "0.0.0"` means “never published” and must not survive the first release. | ai-dev, ai-ticket-generator, doc-number, financial-ledger, qups, stock-movement skills still carry `0.0.0`. |

---

## Simplification

| ID | Simpler model | What agents should do |
| --- | --- | --- |
| **S1** | Two commands, not eight profiles, in day-to-day work. Profiles (`catalog`, `pr`, `full`, `fast`, `integration`, `examples`, `publish`, `features`) stay for CI. | `pnpm eristack plan` then `pnpm ci:pr` on a feature branch. `pnpm ci` only when the change matches `FULL_CI_PATTERNS` (lockfile, turbo, ai-dev, `.github`, root `package.json`). |
| **S2** | Three HTTP shapes with one sentence each: `@eristack/rest` (route table), `@eristack/opinion` (ERP document routes on rest), `@eristack/backseat` (in-browser stand-in for the same paths). | Load `#package-relationships` before adding a fourth router helper. |
| **S3** | UI packages stay split (design-system, form-ui, list-shell, line-grid, doc-shell, …). The simplification is **docs**, not a mega-package. | One `ui-package-stack` section per screen. Per-package docs stay ≤ a getting-started. |
| **S4** | Generated artifacts from one edit: `pnpm knowledge:sync` (catalog, recipes, recommend skill) and `pnpm docs:sync` (`_meta.json`) and `pnpm exec intent install --map` (`AGENTS.md`). | A single `pnpm eristack sync agent` that runs those three when skills or docs change. Today agents forget one and CI fails late. |
| **S5** | Consumer versioning vs library versioning is already two tools. Keep it that way. | This repo: Changesets. Private product monorepo: `@eristack/local-monorepo-versioning`. |

---

## Improvement ideas

Ranked inside each theme. Effort: **S** hours, **M** a few days, **L** a week or more.

### Performance (CI and install, not hot-path math)

| ID | Idea | Effect | Effort |
| --- | --- | --- | --- |
| **Perf-1** | Drop `apps/old-web` from the workspace (P1). | Smaller install and lockfile. | S |
| **Perf-2** | Release workflow: reuse the turbo cache from the CI job (`workflow_run` on CI success) instead of a second full `turbo run build` on every `main` push. | Main pushes currently pay install + build twice (ci.yml 15 min cap, release.yml 20 min cap, parallel). | M |
| **Perf-3** | Typecheck once. Today `build` is `tsup && tsc -p tsconfig.build.json` **and** turbo `typecheck` depends on `^build`. | Every package pays tsc inside build, then the typecheck task runs tsc again. Keep tsc in `typecheck` only if `tsup` does not emit types (`dts: false` — so the second tsc is the declaration build). Measure one package before deleting either step. If `tsconfig.build.json` emits `.d.ts`, it is the declaration build and must stay; the turbo `typecheck` task should not repeat it. | S to measure, M to change |
| **Perf-4** | Vitest workspace (or turbo test cache, which already exists) plus the shared preset (R1). | 72 processes start Vitest. Cache hits already skip unchanged packages. The win is cold CI and local `pnpm test`. | M |
| **Perf-5** | Do not add a shared in-process cache inside money or qups. | Those paths are decimal-correct and tested. Caching would trade correctness for speed. | — |

### Clarity

| ID | Idea | Effect | Effort |
| --- | --- | --- | --- |
| **Clar-1** | R4 + N1: versions in skills match published versions, or disappear. | Agents stop wiring “0.0.0” APIs. | S |
| **Clar-2** | P4: money and timestamp docs collapse to the pages an integrator actually opens. | Fewer contradictory examples. | L |
| **Clar-3** | R6: one ledger-store paragraph, four packages point at it. | Stops the “which drizzle import?” loop. | S |
| **Clar-4** | Banner on stub UI (`filter-builder`, and any sibling whose description contains “Stub”): getting-started states what the app must still build (state, focus trap, editors). | Matches the package. | S |
| **Clar-5** | `tickets/triage.yaml` `as_of` updated whenever a ticket is closed. The file header is the clock. | Agents trust triage over a random ticket markdown. | S |

### AI speed (tokens and wrong turns)

| ID | Idea | Effect | Effort |
| --- | --- | --- | --- |
| **AI-1** | P3: short `AGENTS.md` intent index. | Largest per-turn saving in this repo. The block is mandatory context. | M |
| **AI-2** | S4: one sync command, and `pnpm eristack plan` prints it when skills or docs are dirty. | Fewer “sync catalog” repair commits. | S |
| **AI-3** | Recipe `rationale` stays one load target (already the rule). Add a CI lint: rationale must contain exactly one `` `#skill-id` `` or “load @eristack/…#…”. | Stops recipes that send agents through five docs. | S |
| **AI-4** | Do not read `src/generated/catalog.ts` (1,654 lines) or `recipes.ts` (2,500). Agents use `recommend()` / the recipe yaml row. | Generated files are mirrors. Opening them burns the turn. | Process (skill text) |
| **AI-5** | When `library_version` is gone, catalog rows carry `package.json` version only. | `recommend()` output stays current after Version Packages without editing 133 skills. | S (same as R4) |

### Quality

| ID | Idea | Effect | Effort |
| --- | --- | --- | --- |
| **Q1** | CI check: skill `library_version` matches package version **or** the field is absent. | Locks N1. | S |
| **Q2** | Release job starts from `workflow_run` after CI success on `main` (same commit). | Today release and CI are parallel. A publish can finish while tests are still running, or after an admin merge that skipped failing checks. | M |
| **Q3** | Contract test for the 409 envelope: one table-driven test that imports `jsonError` / `mapDomainError` fixtures. The canonical doc already lists the codes. | New packages copy a test instead of a shape. | S |
| **Q4** | Peer-range cohort playbook (one page in `dev-conventions`): when a real minor is required, list every `^0.x.0` consumer and bump them in the same Version Packages PR. | The patch-only rule is correct. The missing piece is the rare intentional minor, which today looks like a CI failure with no recipe. | S |
| **Q5** | Keep `check-memory-root-exports` (allowlist empty). Any new `createMemory*` on `src/index.ts` fails CI. | This is the quality gate. Do not weaken it to a comment. | — |

### Testing

| ID | Idea | Effect | Effort |
| --- | --- | --- | --- |
| **T1** | Coverage is already “every package has tests” and 17 Drizzle integration files. Next gap is **adapter seams that are still smoke-only**: Nest modules, React providers beyond multitab’s missing-provider test. | Add one render or `Test.createTestingModule` per UI/Nest package that exports a provider, not more core arithmetic tests. | M |
| **T2** | `examples/horizon-a` is the composite. Add one test that a tab `search` round-trips if the example ever mounts `@eristack/multitab` with TanStack search. Until the example has Router search, the package tests in `packages/ui/multitab/tests/search.test.ts` are the proof. | Avoid a second fake ERP. | S when the example grows |
| **T3** | Integration tests stay opt-in via `*.integration.test.ts` and `--verify-covered`. Do not run them a second time inside each package’s unit `test` script. | The CI comment in `run.ts` already treats double-running as the bug. | — |
| **T4** | Snapshot `eristack plan --json` for a docs-only diff and a lockfile diff. | Profile selection (`catalog` vs `full`) is easy to break and expensive when wrong. | S |
| **T5** | Web: library PRs typecheck `apps/web` and skip `next build` (already). A weekly or `ci:full`-label job runs `next build`. | Catches site breakage without putting Next on the library PR path. | S |

### Deployment pace

| ID | Idea | Effect | Effort |
| --- | --- | --- | --- |
| **D1** | R5 so Version Packages can merge without a catalog conflict. | Removes the recurring human merge on `changeset-release/main`. | S |
| **D2** | Q2 so publish waits for CI, **and** Perf-2 so that wait does not mean a cold rebuild. | Faster reliable publish, not a slower one. | M |
| **D3** | Changesets batching is already “many commits, one Version Packages PR”. Keep feature PRs free of `package.json` version edits. | Pace comes from merging features; versions ship on the bot PR. | Process |
| **D4** | `ci:full` label exists for PRs that should not use affected mode. Use it when root `package.json` / ai-dev / workflows change, instead of hoping affected mode notices. | Those paths already force full mode via `FULL_CI_PATTERNS`. The label is the override when the pattern list is wrong. | Process |
| **D5** | Agensi pack attach stays a warn-step on ai-knowledge publish (human OAuth). Do not block npm publish on Agensi. | Listing lag is acceptable; npm lag is not. | — |

---

## Suggested order

If one sprint is funded, do it in this order. Each item is independently shippable.

1. **R4 + Q1** — skill versions (AI speed and quality, small diff if the field is deleted and the catalog generator reads `package.json`).
2. **R5 + D1** — stable catalog timestamp (unblocks every Version Packages PR).
3. **P1** — old-web out of the workspace (install).
4. **P2** — delete stale WIP after a skim.
5. **R1** — Vitest preset.
6. **AI-1** — shorter `AGENTS.md` index (needs an Intent template change or a post-step in `intent install --map`; confirm the generator allows a compact block before editing `AGENTS.md` by hand — the file says the block is generated).
7. **Q2 + Perf-2** — release after CI, warm cache.
8. **P4** — money/timestamp doc collapse (largest clarity win, largest review).

---

## Explicitly out of scope

- New `@eristack/*` packages (that is `roadmap/horizon.md` and `_ai-docs/brainstorm/`).
- Merging UI packages into one “erp-ui”.
- Re-testing Drizzle stores that already have `drizzle.integration.test.ts`.
- Rewriting `redesign/` or the August backlog.
- Runtime micro-optimizations in `@eristack/money` or `@eristack/qups`.
