# Stage 0 report

Date: 2026-12-19. Commit base: `9cb8376`. Inputs: `out-W1` … `out-W4` (reviewed), W5 blocked on owner input.
Every statement is labelled. Group sizes below were computed by the planner from `out-W1-inventory.md` using the §4.2 mapping in `directive.md`.

## 1. Verified facts

| # | Fact | Source |
| --- | --- | --- |
| F1 | 70 publishable packages, all on npm, none private. Layers: primitive 18, service 20, ui 12, capability 8, infrastructure 7, registries 3, ai 2. | W1 |
| F2 | 25 packages peer on `react`, 21 on `drizzle-orm`, 21 on `express`/`@nestjs/common`, 32 on another `@eristack/*`. | W1 |
| F3 | Total built size (`dist`) is ~23.5 MB across all packages. `id-wilayah` source is 7 MB (bundled dataset); the next largest `src` is `money` at 260 KB. | W1 |
| F4 | 234 source imports of `@eristack/*`, 59 package-level edges. 7 cycles; 5 involve `backseat`, 2 are packages importing their own subpath (harmless). No cycles in test code. | W2 |
| F5 | Backseat's only imports of spine packages are four dynamic imports in `seeds/horizon-document-spine.ts`, plus the real runtime use of `entity-id`. Spine packages' `/backseat` subpaths import backseat's `adapters`, `store`, `testing`. 14 packages have `/backseat` + `/backseat/store`; 4 of them are loaded by the seed file. | W3 |
| F6 | Backseat declares 5 peers it never imports (`abac`, `rbac`, `timestamp`, `data-grid`, `doc-transitions`). | W3 |
| F7 | 126 commits touched `.changeset` and 29 were `chore: version packages` in 90 days. 75 inter-package peer edges. CONTRIBUTING lines 108–113 are count-driven rules. | W4 |
| F8 | Dec 19 publish failed on attempt 1 (E404 auth), succeeded on attempt 2 after the token swap. All 8 packages are now on npm. | W4 + planner check |
| F9 | Release is `workflow_run`-triggered; it does not appear in the commit's check list. | W4 + earlier investigation |

## 2. Grouping test (directive §4.2)

Computed from W1, group by group:

| Group | Pkgs | Subpaths | dist KB | External peers | Verdict |
| --- | ---: | ---: | ---: | ---: | --- |
| primitives | 18 | 33 | 4,596 | 6 | **Holds.** Coherent, low peer footprint. |
| business | 9 | 30 | 3,964 | 8 | **Holds.** |
| platform | 22 | 109 | 9,320 | 12 | **Too big and mixed.** See 2.2. |
| drizzle | 2 | 1 | 208 | 3 | Holds, but see 2.3. |
| ui | 12 | 6 | 1,376 | 4 | **Holds.** |
| registries | 3 | 4 | 1,312 (src 7,080) | 1 | **Holds, per-dataset** because of `id-wilayah` (F3). |
| standalone (backseat, ai-knowledge, ai-ticket-generator, local-monorepo-versioning) | 4 | 12 | 2,788 | 6 | Holds. |

### 2.1 Group dependency order (FACT, from peer edges)

`primitives` ← `platform` ← `business` ← `drizzle`; `ui` sits above `primitives`/`platform`/`business`. Cross-group peer edges are **acyclic** (only `business -> platform` exists, never the reverse). The one exception is `backseat`, which is both imported by and importing `platform`/`business`. **The cycle is the only structural obstacle to this grouping.** (INFERENCE from the counts: platform→standalone 8, business→standalone 6, standalone→platform 6, standalone→business 2.)

### 2.2 `platform` should probably split (RECOMMENDATION)

22 packages, 109 subpaths, ~9.3 MB, 12 external peers is the heaviest unit and mixes two audiences:

- **Policy and identity core:** abac, pbac, rbac, jwt-auth, oauth, api-key, epoch, idempotency, outbox, health, rate-limit, data-grid, rest, opinion, logger, vercel-adapters.
- **Vendor integrations:** comms (sendgrid, postmark, mailgun, resend, twilio, vonage, meta-whatsapp), file-manager (AWS S3), payment-manager (Stripe, Xendit), pdf-render, spreadsheet-render, email-template.

The second set carries the vendor SDK peers and is used by fewer consumers. Candidate: `@eristack/platform` and `@eristack/integrations`. Stage 2 should decide using W5 usage data.

### 2.3 `@eristack/drizzle` peers upward (FACT, W1)

`@eristack/drizzle` has **required** peers on `doc-number`, `epoch`, `jwt-auth`, `rbac`, `entity-id`. An "infrastructure" package depending on four services shows the layer folders do not describe real dependency direction (supports Decision B). Under consolidation it becomes a top-of-graph schema composer. Keep it separate, or make it `business/drizzle-schema`; Stage 2 decides.

## 3. Hypothesis scorecard

| Directive claim | Status after Stage 0 |
| --- | --- |
| Pain is package count, not missing registry | **Supported.** F7, F8, F9 and the peer-edge count. |
| Backseat cycle is architectural | **Supported, and cheap to fix.** One seed file. F5. |
| Layer folders carry no dependency meaning | **Supported.** 2.3. Cross-group edges show a different real order. |
| Merging by domain bounded by peer footprint works | **Largely supported**, with `platform` needing a split. |
| Runtime-axis split (core/server/react) | Already rejected in the directive. W1 confirms: `money` alone has 8 runtime subpaths. |
| Trusted Publishing is the long-term auth path | Unchanged. Urgency lowered (F8). |

## 4. Risk register

| ID | Risk | Likelihood | Impact | Mitigation | Owner |
| --- | --- | --- | --- | --- | --- |
| R1 | ~~Shim range policy~~ **Withdrawn 2026-12-19.** Owner: no shims; deprecate old names and migrate consumers once (directive §4.4a). | n/a | n/a | n/a | n/a |
| R2 | Consolidated tarball size grows (platform ≈ 9.3 MB dist) | Medium | Medium | Split `platform` (2.2). Measure after build; consider stripping sourcemaps and shipping one module format if allowed. | Stage 2 |
| R3 | Subpath imports leak a peer into the wrong entry point (e.g. `core` code importing React) | Medium | High | Lint rule in `tooling/checks`: each subpath may import only its declared peers. Stage 3. | Stage 3 |
| R4 | Intent skills / recipes / `AGENTS.md` mapping breaks silently | Medium | Medium | Mapping table drives `sync`; `pnpm check` fails on dangling skill ids. | Stage 4 |
| R5 | `/backseat` subpaths import `@eristack/backseat/testing` for default stores | Low | Low | Moot if backseat is demoted/abandoned (directive §4.4). | Stage 2 |
| R6 | ~~Double instance via shim~~ **Withdrawn** with shims. A consumer that mixes old and new names during migration can still get two copies; migrate each consumer in one pass. | Low | Medium | Migrate per consumer atomically. | Stage 4 |
| R7 | New package names need bootstrap publishes (cannot trust-publish a name that does not exist yet) | Certain | Low | One-time human step per new name; list in Stage 4. | Owner |
| R8 | Consolidation hides a real consumer need for independent versioning of a core primitive | Low–medium | Medium | Open question 2 to owner. | Owner |
| R9 | Unknown consumer usage (W5 blocked) | Certain until answered | Medium | Owner supplies paths. | Owner |
| R10 | Release invisibility repeats (failed publish unnoticed) | Medium | Medium | `workflow_dispatch` on Release; commit-visible status. Independent of reorg; can ship now. | Anyone |

## 5. Cheap wins available regardless of the reorg (RECOMMENDATION)

1. Remove the five unused backseat peers (F6). No behaviour change. Needs a changeset for `@eristack/backseat`.
2. Add `workflow_dispatch` to `release.yml` and a CONTRIBUTING note that green CI is not released (R10).
3. Note: `jwt-auth` marks `zod` as a required peer while every sibling marks it optional. Check whether this is intentional (INFERENCE: probably an oversight).

These should run through the normal backlog, not the reorg program.

## 6. Owner decisions (updated 2026-12-19)

1. **Consumer sample:** `tiga-sekawan-erp`, W5 running. Resolved.
2. **`platform` split:** accepted, by responsibility; vendors become subpaths with anti-bloat rules (directive §4.2, §4.2a). Resolved.
3. **Shims:** not needed; deprecate old names (directive §4.4a). Resolved.
4. **Backseat:** W5 shows Tiga uses it in production (store port, Drizzle store, Express workshop boot). Revised: split into A (store/contract, keep) and B (in-browser engine, freeze). Pending owner confirmation (directive §4.4).

## 7. Next: Stage 1–2 work orders

Planner issues these after the owner answers 1 and 4. Each gets the same order format as `W1`–`W5`.

| Order | Task | Worker output |
| --- | --- | --- |
| W6 | For each package, list public exports per subpath (read `exports` + index files) | `out-W6-exports.md`: the raw material for the mapping table |
| W7 | Draft `mapping.yaml`: old name → new package/subpath, from W6 and the §4.2/2.2 groups | `mapping.yaml` (reviewed by planner) |
| W8 | Spike: take `comms` (all vendor drivers) and show it as one package with one subpath per vendor and one optional SDK peer each. Build in `/tmp`, no repo edits; report dist size per subpath and what a consumer of one vendor actually installs | `out-W8-vendor-subpath-spike.md` |
| W9 | Design check: for each proposed group, list subpath → external peers; flag violations of the one-SDK-per-subpath rule and the size budget | `out-W9-peer-matrix.md` |

W8 is the key risk burn-down: it tests the anti-bloat design (directive §4.2a) on the heaviest vendor package before anything is moved. W6/W7 start immediately; W8/W9 follow the W5 backseat answer.

## 8. W5 addendum

Tiga Sekawan declares and imports 43 of the 70 packages (711 imports, 93 subpaths). Co-usage supports the groupings: `money`+`timestamp` (20 files), and `jwt-auth`/`rbac`/`epoch`/`doc-number`/`data-grid` repeatedly together (8-11 files each), matching `primitives`, `access`, `runtime`, `business`. Tiga still imports the retired `@eristack/ai-workflow` (4 imports), which is a migration item for that consumer.
