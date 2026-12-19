# W12 — Projected group sizes and peer/size lint spec

2026-12-19 · commit `9cb8376` (per W1 inventory)

## 1. `tooling/checks` structure

**FACT:** The repo gate is `tooling/check.mjs`, which runs a fixed ordered list of shell commands; it does not auto-discover `tooling/checks/*.mjs` (`tooling/check.mjs` lines 16–34).

| Phase | Label | Command |
| --- | --- | --- |
| Repo (pre-build) | generated files in sync | `node tooling/sync.mjs --check` |
| Repo | changesets policy | `node tooling/checks/changesets.mjs` |
| Repo | publish dependency hygiene | `node tooling/checks/publish-deps.mjs` |
| Repo | intent skills | `node tooling/checks/skills.mjs` |
| Repo | cross-cutting skill sources | `node tooling/checks/skill-sources.mjs --ci` |
| Repo | no createMemory on root exports | `node tooling/checks/memory-exports.mjs --ci` |
| Repo | recipe trigger overlap | `node tooling/checks/recipe-overlap.mjs` |
| Repo | planning backlog | `node tooling/checks/planning.mjs` |
| Post-build | export maps resolve to dist | `node tooling/checks/exports.mjs` |
| Post-build | (other) | ticket subscription + drizzle integration coverage |

**FACT:** Each check under `tooling/checks/` is a standalone Node ESM script: glob or walk the repo, accumulate string errors, `console.error` + `process.exit(1)` on failure, else print `OK` (`tooling/checks/publish-deps.mjs`, `tooling/checks/exports.mjs`, and siblings).

**FACT:** Registration is manual: add a `[label, "node tooling/checks/<name>.mjs …"]` tuple to `REPO_CHECKS` or `POST_BUILD` in `tooling/check.mjs`. Size/peer lint fits **post-build** (needs `dist/` like `exports.mjs`).

**FACT — typical inputs:**

| Check | Reads |
| --- | --- |
| `changesets.mjs` | `.changeset/*.md`, all `packages/**/package.json` versions |
| `publish-deps.mjs` | every publishable `packages/<layer>/<name>/package.json` (`dependencies`, `peerDependencies`, `peerDependenciesMeta`, `devDependencies`) |
| `exports.mjs` | same package list + `exports` maps, on-disk `dist` artifacts, `tsup.config.ts` `entry`, workspace `src`/`tests` for `@eristack/*` import vs export map |
| `planning.mjs` | `planning/backlog.yaml`, `planning/items/*` |
| `skills.mjs` / `skill-sources.mjs` | root `package.json` `intent.skills`, per-package `skills/`, `AGENTS.md` |

**INFERENCE:** New budget/peer checks should follow `exports.mjs` + `publish-deps.mjs`: shared `listPublishablePackages()` helper (today duplicated), post-build placement, no new npm dependencies.

## 2. Projected size per proposed group package

### 2.1 Whole `dist/` per group (W1)

**FACT:** `dist KB` summed by W9 member lists from `planning/reorg/stage-0/out-W1-inventory.md` (`du -sk <pkgdir>/dist` provenance in W1).

| Proposed group | Members (count) | Sum dist KB (W1) | Largest member (dist KB) |
| --- | ---: | ---: | --- |
| `primitives` | 18 | 4596 | money 2036 |
| `business` | 9 | 3964 | doc-number 1120 |
| `access` | 6 | 3428 | jwt-auth 1256 |
| `runtime` | 10 | 3168 | data-grid 1488 |
| `standalone` | 4 | 2788 | backseat 1308 |
| `ui` | 12 | 1376 | multitab 480 |
| `registries` (3 npm packages) | 3 | 1312 | id-wilayah 1012 |
| `files` | 3 | 1064 | file-manager 960 |
| `payments` | 1 | 852 | payment-manager 852 |
| `comms` | 2 | 808 | comms 768 |
| `drizzle` | 2 | 208 | drizzle 168 |

**FACT:** W9 header totals for the same unions match these sums where listed (`out-W9-peer-matrix.md`: primitives 4596, business 3964, access 3428, runtime 3168, etc.).

**INFERENCE:** After consolidation, tarball size per group npm package is bounded below by this sum; shared chunks across current packages could reduce duplicate bytes, while a single export map may retain all current entry points.

### 2.2 Per-subpath export entry size (dist ESM `default` artifact)

**FACT:** W6 (`out-W6a-exports.md`, `out-W6b-exports.md`) lists subpaths and entry `source file` paths but **no byte sizes**.

**FACT:** Measured 2026-12-19: for each publishable `packages/<layer>/<name>/package.json` `exports` key (excluding `./package.json`), resolve `exports[subpath].import.default` (same helper as `tooling/checks/exports.mjs`), `stat` the file under `dist/` — **264** ESM entry artifacts, **0** missing (post-build tree already present).

**FACT — distribution over all 264 entry artifacts:**

| Stat | KB (ceil bytes/1024) |
| --- | ---: |
| min | 1 |
| median | 2 |
| p90 | 6 |
| max | 165 |

**FACT — sum of entry artifacts by proposed group** (same W9 member → group map as §2.1; registries split per W9):

| Group | W9 subpath count (inventory) | Entry artifacts (count) | Sum entry KB | Max single entry KB | Notable max entries |
| --- | ---: | ---: | ---: | ---: | --- |
| `primitives` | 33 | 51 | 99 | 14 | `./money/drizzle` 14 |
| `business` | 30 | 43 | 121 | 26 | `./qups/drizzle` 26 |
| `access` | 37 | 43 | 153 | 27 | `./oauth/client` 27 |
| `runtime` | 37 | 43 | 104 | 10 | `./data-grid/react` 10 |
| `standalone` | 12 | 16 | 249 | 165 | `./ai-knowledge` `.` 165 |
| `ui` | 6 | 17 | 51 | 10 | `./spreadsheet-operator/react` 10 |
| `comms` | 13 | 15 | 47 | 10 | `./comms/drizzle` 10 |
| `files` | 11 | 14 | 33 | 7 | (several adapters ≤7) |
| `payments` | 11 | 12 | 38 | 12 | `./payment-manager/drizzle` 12 |
| `drizzle` | 1 | 3 | 4 | 2 | `./drizzle/schema` 2 |
| `registries:*` | 1–2 each | 2–3 each | 2–4 | 2 | (small index bundles) |

**INFERENCE:** Entry-file KB ≪ whole-package `dist KB` because tsup emits shared `chunk-*.js` under the same `dist/` tree (e.g. **FACT:** `@eristack/money` dist 2036 KB per W1 vs max entry `./drizzle` 14 KB). A useful budget must cover **entry + attributable chunks** or **per-subpath `du` of the entry’s chunk graph** — not entry files alone.

## 3. Per-subpath size budget (INFERENCE)

**FACT — package-level `dist KB` today (70 packages, W1):** min 40, median 132, p90 984, max 2036.

**FACT — entry-level ESM artifact KB today (264 subpaths, §2.2):** min 1, median 2, p90 6, max 165.

### Option A — Entry ceiling + package guardrail (strict on imports, loose on chunks)

| Rule | Threshold | Justification |
| --- | --- | --- |
| Warn | ESM entry file > **12 KB** (~2× entry p90 6) | Flags outliers before chunk attribution |
| Fail | ESM entry file > **32 KB** (~5× entry p90) | Current max 165 KB violates until chunk split or registries excluded |
| Fail (group package) | Whole `dist/` > **4500 KB** | Just above max group sum today (`primitives` 4596) — forces explicit waiver for registry-heavy groups |

**INFERENCE:** With Option A as stated, **1** current entry fails hard (`@eristack/ai-knowledge` `.` 165 KB); **0** entries in 12–32 KB band.

### Option B — Attributed bundle budget (aligned with consumer import cost)

| Rule | Threshold | Justification |
| --- | --- | --- |
| Measure | For each `exports` subpath, `du -sk` all `dist` files reachable from that entry’s static `import` graph (or tsup metafile when added) | Entry-only stats miss 90%+ of bytes (§2.2) |
| Warn | Attributed KB > **256 KB** | Between median package dist (132) and p90 (984) |
| Fail | Attributed KB > **1024 KB** | Near `id-wilayah` / `oauth` whole-package scale without blocking `money`/`data-grid` yet |

**INFERENCE:** Option B needs tsup `metafile` or a conservative `du` of `dist/` per package until graph attribution exists — **effort M** vs Option A **S** for a first check.

## 4. Peer lint spec (four rules)

Violation counts below: **FACT** when derived from `out-W9-peer-matrix.md` and/or corroborating `packages/*/*/package.json`; supplemental **FACT** scan noted where W9 has no subpath-import column.

### Rule (a) — Subpath imports only declared peers/deps

**Intent:** For each export subpath, every bare module specifier (`@eristack/*`, `react`, `drizzle-orm`, …) in that subpath’s `src` tree must appear in the same package’s `peerDependencies` or `dependencies` (self-imports excluded).

| Field | Spec |
| --- | --- |
| Inputs | `package.json` `exports` keys; TypeScript under `src/` mapped to subpaths (W6 entry layout); `peerDependencies`, `dependencies` |
| Algorithm | (1) List publishable packages. (2) Map each `src` file to nearest export subpath. (3) Regex static `import`/`export from` specifiers. (4) Normalize to package name. (5) If not `.` / `node:` / same-package, require name in peer∪deps. (6) Emit per file. |
| Failure message | `{pkg}{subpath}: imports {spec} but neither peer nor dependency (declare or make type-only import)` |
| Violations today | **3** — **FACT:** read-only scan 2026-12-19: `@eristack/doc-number` `src/rest/openapi.ts` → `@eristack/rest` (undeclared peer; **FACT** W9 cross-group edge `business → runtime` via doc-number → data-grid, not rest); `@eristack/hash-chained-ledger` `src/testing/hcl-harness.ts` → `better-sqlite3`, `@internal/test-harness` |

### Rule (b) — Subpath-scoped peers must be optional

**Intent:** If peer `P` appears in import graph of subpath set `S` and `S` is a proper subset of all export subpaths, `peerDependenciesMeta[P].optional` must be true.

| Field | Spec |
| --- | --- |
| Inputs | Same as (a); `peerDependencies`, `peerDependenciesMeta` |
| Algorithm | (1) Build peer → set of subpaths that reference it. (2) For each peer with 0 < \|subpaths\| < \|all subpaths\|, require optional meta. (3) Skip peers required on every subpath. |
| Failure message | `{pkg}: peer {peer} used only on {subpaths} but not optional` |
| Violations today | **5** — **FACT:** scan 2026-12-19: `@eristack/opinion` → `@eristack/rest`, `@eristack/pbac`; `@eristack/valuations` → `@eristack/hash-chained-ledger`, `@eristack/entity-id`, `@eristack/money` |

**FACT (W9 group hygiene, related):** **2** group-external-peer rows with `optional in all?` = **no** — `access` / `jwt-auth` / `zod`; `ui` / `list-shell` / `@tanstack/react-query` (`out-W9-peer-matrix.md` external peer tables).

### Rule (c) — Cross-group `@eristack` peer graph acyclic

**Intent:** Among proposed groups in W9 (`primitives`, `business`, `access`, `runtime`, `comms`, `payments`, `files`, `ui`, `drizzle`, `standalone`, registries separate), directed edges from member A → member B (any `@eristack` peer) must not form a cycle.

| Field | Spec |
| --- | --- |
| Inputs | W9 member lists; each member `package.json` `peerDependencies` keys `@eristack/*`; static map old package short name → group (W9 tables) |
| Algorithm | (1) For each `@eristack/foo` peer, add edge `group(importer) → group(foo)`. (2) Ignore optional-only edges if policy wants strict runtime graph; default: include all peers W9 includes. (3) Tarjan SCC. (4) Fail on SCC size > 1. |
| Failure message | `group peer cycle: {g1} → … → {g1} (e.g. {importerPkg} → {peerPkg})` |
| Violations today | **1** — **FACT:** W9 §Cross-group graph documents SCC `{runtime, access}` via `opinion → pbac` and `jwt-auth → data-grid` (`out-W9-peer-matrix.md`). **FACT:** **2** cross-group edges in that SCC. **INFERENCE:** Including `standalone`, W9 notes a larger SCC involving `backseat` (still **1** violating SCC set, not acyclic). |

### Rule (d) — `react` peer must be optional

**Intent:** If `react` is listed in `peerDependencies`, `peerDependenciesMeta.react.optional === true` (UI and adapter packages may ship server-only subpaths without forcing `react` install).

| Field | Spec |
| --- | --- |
| Inputs | All publishable `package.json` |
| Algorithm | (1) If `"react"` in `peerDependencies`. (2) Require `peerDependenciesMeta.react.optional === true`. (3) Count packages failing. |
| Failure message | `{pkg}: react peer must be optional (peerDependenciesMeta.react.optional)` |
| Violations today | **8** — **FACT:** W9 P-b lists eight `ui` packages with required `react` (no optional meta); corroborated **FACT:** `package.json` scan — `@eristack/command-palette`, `doc-shell`, `feedback`, `filter-builder`, `form-ui`, `line-grid`, `list-shell`, `master-detail`. **FACT:** **17** packages already mark `react` optional (includes `money`, `data-grid`, `backseat`, etc.). |

### Violation summary (today)

| Rule | Count |
| --- | ---: |
| (a) undeclared peer/dep import | 3 |
| (b) subpath-scoped peer not optional | 5 |
| (c) group-level peer cycle (SCC) | 1 |
| (d) `react` not optional | 8 |

## 5. Effort to add to `tooling/checks`

| Deliverable | Size | Notes |
| --- | --- | --- |
| Rule (d) `react` optional | **S** | Same shape as `publish-deps.mjs` (~30 lines) |
| Rule (c) group acyclic | **S** | Hard-code W9 group map + peer edges; update only on reorg |
| Rule (b) optional subpath peers | **M** | Reuse export/subpath walker from (a) |
| Rule (a) import ⊆ peers/deps | **M** | Share parser with `exports.mjs`; exclude tests/`./testing` per policy |
| Entry/size Option A | **S–M** | Post-build `stat` loop + allowlist for `ai-knowledge` / registries |
| Entry/size Option B | **L** | tsup metafile plumbing per package |

**INFERENCE:** Ship **(d) + (c)** in `REPO_CHECKS` first (no `dist`), **(a)+(b)+Option A** in `POST_BUILD` after `exports.mjs`; **overall ~M** for a minimal useful tranche, **L** with attributed bundle budgets.

## Blockers

- **FACT:** W6 exports tables omit per-subpath byte sizes; §2.2 supplements with a one-off `stat` pass (allowed read-only on `packages/*/dist`).
- **INFERENCE:** Rule (a) count **3** uses a src scan, not W9 columns; W9 supplies group/peer context only.

## git status --short

```
?? planning/reorg/stage-0/out-W10-jwt-auth.md
```