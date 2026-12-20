# ERISTACK REORGANIZATION — REVISED DIRECTIVE (v2)

**Status:** Draft for owner decision. Supersedes `source-brainstorm.md` (ChatGPT's brainstorm) as the working document; `source-brainstorm.md` stays as the idea source.
**Authors:** ChatGPT (general brainstorm, `source-brainstorm.md`) → revised by the specific-pass reviewer (this file).
**Mode:** Deliberative. Nothing here is implemented. Every decision below is tagged `FACT`, `INFERENCE`, `RECOMMENDATION`, or `OPEN`.

---

## 0. How to read this

`source-brainstorm.md` is kept in spirit and mostly in substance. What this revision changes:

1. **Cuts the scale of the answer to fit the scale of the problem.** The original proposes a registry, CLI, second lockfile, and consumer-side build. The evidence below says the main pain is package _count_, and count has a cheaper fix.
2. **Replaces hypotheses with measured facts** where the repo can answer them.
3. **Defers the heavy machinery behind explicit triggers** instead of deleting it (section 7).
4. **Shrinks the document itself.** The original is 2,225 lines. Any agent that loads it pays for it in context. This one is meant to be loaded whole.

Credit where due. These parts of `source-brainstorm.md` are adopted unchanged: the planning-before-implementation sequence, the evidence-labelling discipline, the requirement that no decision is final merely because it sounds reasonable, "do not conflate resource dependencies with package dependencies", "do not duplicate pnpm/Git/npm responsibilities", "do not assume every resource is a package", and the closing principle (centralize reasoning, decentralize execution).

---

## 1. Mandate (condensed)

The reviewer acts as architect and planner, not implementer. Output is a decision record specific enough that an implementation agent executes and verifies without redesigning.

Doctrine, reduced from the four traditions in `source-brainstorm.md` §2 to what each actually contributes:

| Tradition        | What we keep                                                                         |
| ---------------- | ------------------------------------------------------------------------------------ |
| Prussian staff   | Recon before commitment. Mission-level orders; implementers keep freedom on details. |
| Napoleonic code  | One terminology, one standard, explicit ownership.                                   |
| German precision | Acceptance criteria and reproducibility for every change.                            |
| Academic method  | Alternatives evaluated, assumptions written down, fact vs inference separated.       |

The theatre around these (titles, "classification", chain of command) is dropped. It added tokens, not decisions.

---

## 2. Stage 0 findings already available (FACT)

Collected from the current repo and GitHub, 2026-12-19. Stage 0 proper should re-verify and extend these.

### 2.1 Shape

- **~70 publishable packages** under `packages/` in 7 layer folders (`primitive`, `capability`, `service`, `infrastructure`, `registries`, `ui`, `ai`) plus `apps/web`.
- All are `0.x`. Most are `0.1.x`; a few core ones have moved (`money 0.3.6`, `jwt-auth 0.4.7`, `qups 0.3.5`).
- Every capability/service package already ships **runtime subpaths**: `drizzle`, `rest`, `express`, `nest`, `react`, `client`, `backseat`, `zod`, `testing`. `money` alone exports 8 subpaths.

### 2.2 Dependency weight

- Pure-TS primitives (`money`, `percent`, `fraction`, `uom`, `dimension`, `geo`): only `decimal.js` plus optional `zod`/`react`.
- Server-heavy: anything with `drizzle`, `express`, `nest` peers.
- UI: 12 packages, all peer on `react`; they chain on each other (`line-grid → form-ui → design-system`).
- Data: `id-wilayah` is **~8 MB** on disk (bundled). `iso-3166` and `unlocode` are about 0.3 MB each.
- The same four-to-six optional peers (`@nestjs/common`, `express`, `drizzle-orm`, `react`, `zod`, `@tanstack/react-query`) repeat across about 25 packages.

### 2.3 Coupling and cycles

- `backseat` peers on `pbac`, `epoch`, `qups`, `jwt-auth`, `rbac`, `abac`, `data-grid`, `doc-transitions`, `entity-id`, `timestamp`.
- Those same packages peer on `backseat` (via their `/backseat` subpaths).
- **This is a real dependency cycle expressed through optional peers.** It caused the `@eristack/backseat#typecheck` CI failure (TS2307 on `@eristack/*/backseat`) and a rejected fix (Turbo cyclic graph when added as devDependencies). Cause is architectural, not accidental.

### 2.4 Release mechanics

- Release is a separate `workflow_run` workflow, invisible on the commit's check list. Publish for the Dec 19 train **failed** (`npm E404` on PUT; stale or under-scoped `NPM_TOKEN`). 8 packages did not ship (`ai-knowledge 0.1.28`, `ai-ticket-generator 0.1.3`, `qups 0.3.6`, `address 0.1.2`, `money 0.3.7`, `percent 0.1.3`, `timestamp 0.1.6`, `data-grid 0.2.7`).
- npm **Trusted Publishing is per package, not per org/scope** (open request: npm/cli#8877). With ~70 packages that is ~70 trust records to create and maintain. Bulk via `npm trust github` or `npm-trust` exists but each _new_ package still needs a bootstrap publish before trust can be set.
- Changesets rules in `CONTRIBUTING.md` (one package per file, peer-range cohort bumps on any minor, consumed-changeset cleanup on long-lived branches) exist largely **because** of package count.

### 2.5 Misattributed problems (distinguish perceived from actual)

| Symptom                          | Actual cause                                                            | Not caused by                                                                               |
| -------------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Publish failed, nothing released | Credential/auth config                                                  | Package model                                                                               |
| "Release didn't run" confusion   | `workflow_run` doesn't show on commit checks                            | Package model                                                                               |
| Backseat typecheck failure in CI | Peer cycle (2.3) + missing optional peers on clean install              | Source vs artifact distribution                                                             |
| Painful releases overall         | Package count (peer cohorts, per-package trust, per-package changesets) | Lack of a registry                                                                          |
| Hard to find "the right package" | Weak discoverability                                                    | Package boundaries as such. Already largely solved by `recommend()`, recipes, Intent skills |

The original §5 asked for exactly this distinction. It is the most important result so far: **several headline pains are not architecture problems**, and the architecture ones trace to _count_ and _one cycle_.

---

## 3. Review of the owner's hypotheses (`source-brainstorm.md` §6)

| #   | Hypothesis                               | Verdict                                             | Reason                                                                                                                                                     |
| --- | ---------------------------------------- | --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 6.1 | Resource ≠ package                       | **Accept, narrowly.**                               | Valid and already half-true: subpaths _are_ sub-package resources. Formalize as "resource = subpath + metadata", not a new installable.                    |
| 6.2 | Source-first distribution as first-class | **Reject as default; keep for UI only.**            | Copied source has no automatic fix propagation. Fine for UI components; dangerous for money, ledger, tax, QUPS, where a bug fix must reach every consumer. |
| 6.3 | Eristack-native orchestration            | **Defer.**                                          | Build only if merged packages + subpaths demonstrably fail (see triggers, §7).                                                                             |
| 6.4 | pnpm mandatory                           | **Accept as a supported default, not a hard gate.** | Cheap to state. Costs little. Don't enforce in tooling until a real incompatibility appears.                                                               |
| 6.5 | Consumer-side compilation as default     | **Reject as default.**                              | Moves tsconfig, bundler, and module-resolution support onto Eristack. Today's backseat CI failure is that class of problem at small scale.                 |
| 6.6 | Hybrid distribution                      | **Reduce.**                                         | Artifacts everywhere; source only for UI scaffolding. No unified two-mode metadata system until the second mode has a second user.                         |
| 6.7 | Serverless-first registry                | **Accept the principle.**                           | Git + static manifests, no backend. Already the direction via `recipes.yaml`, `catalog`, Intent skills.                                                    |

---

## 4. Decision A (primary): consolidate packages, keep fine grain as subpaths

**RECOMMENDATION.** Reduce ~70 published packages to roughly **8–12**, keep every current package as a **subpath**, and keep the existing runtime subpaths (`/drizzle`, `/express`, `/nest`, `/react`, `/zod`, `/backseat`, `/testing`) as-is.

### 4.1 Axis of consolidation. Correction to the earlier chat advice

The earlier conversational suggestion was to cut by runtime (`core`, `server`, `react`). **After reading the inventory, that is wrong for this repo.** The runtime split already exists _inside_ each package as subpaths. Cutting horizontally would pull `money/drizzle`, `money/react`, `money/zod` away from `money`, destroying the cohesion that makes `@eristack/money` easy to reason about.

The correct axis is **domain cohesion bounded by peer footprint**:

> Merge packages that (a) are consumed together, (b) release together, and (c) have compatible optional-peer sets. Keep apart anything that adds weight, a different runtime, or a different audience.

Runtime still matters, but at the **subpath and optional-peer level**, not the package level.

### 4.2 Candidate grouping (hypothesis for Stage 2 to test, not a final decision)

| Proposed package                                    | Absorbs                                                                                                                                                                                                                             | Why one unit                                                                | Notes                                                                                                 |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `@eristack/primitives`                              | money, percent, fraction, timestamp, uom, dimension, geo, address, phone, email-address, person, contact, checksum, entity-id, currency-pair, business-calendar, fiscal-calendar, payment-instrument                                | Pure TS, same deps (`decimal.js`, optional `zod`), always consumed together | Largest win. Subpaths `primitives/money`, `primitives/money/drizzle`, `primitives/money/react`.       |
| `@eristack/business`                                | qups, tax, rounding-policy, doc-number, doc-transitions, opinion, financial-ledger, stock-movement, valuations, hash-chained-ledger                                                                                                          | Money-driven business logic; consistent peer set (`money`, `drizzle-orm`)   | Fold `primitives` in as a hard dependency, not a peer.                                                |
| `@eristack/access` | rbac, abac, pbac, jwt-auth, oauth, api-key | Responsibility: who may do what (identity, roles, policy, tokens) | Express/Nest/React adapters stay as subpaths. |
| `@eristack/runtime` | rest, health, logger, vercel-adapters, rate-limit, idempotency, outbox, epoch, data-grid | Responsibility: how a service runs and serves lists (routes, health, logging, replay safety, data versions, list queries) | `data-grid` and `epoch` are borderline; Stage 2 decides. |
| `@eristack/messaging` | comms, email-template | Responsibility: outbound messages. Email, SMS, WhatsApp vendors are **subpaths**, not packages | See 4.2a vendor rule. |
| `@eristack/payments` | payment-manager | Responsibility: taking payments. Gateways (Stripe, Xendit, …) are **subpaths** | See 4.2a vendor rule. |
| `@eristack/files` | file-manager, pdf-render, spreadsheet-render | Responsibility: files and rendered documents. S3 is a **subpath** | See 4.2a vendor rule. |
| `@eristack/drizzle`                                 | drizzle, drizzle-kit-helpers                                                                                                                                                                                                        | App boot and DB tooling; DB-driver peers                                    | May stay one package or fold into `platform/drizzle`. OPEN.                                           |
| `@eristack/ui`                                      | design-system, form-ui, line-grid, list-shell, filter-builder, doc-shell, master-detail, multitab, command-palette, policy-ui, spreadsheet-operator, feedback                                                                       | React-only, mutually chained already                                        | Tailwind/CSS exports preserved as subpaths.                                                           |
| `@eristack/registries` (or one package per dataset) | iso-3166, unlocode, id-wilayah                                                                                                                                                                                                      | Datasets, size-driven                                                       | **`id-wilayah` (~8 MB) must not ride along with `primitives`.** Per-dataset packages are safer; OPEN. |
| `backseat` | backseat | Prototyping tool, **demoted** | See 4.4. Not part of the consolidated spine. |
| `@eristack/ai-knowledge`                            | ai-knowledge                                                                                                                                                                                                                        | Dev-time knowledge + Intent skills                                          | Stays separate. Not an app dependency.                                                                |
| `@eristack/ai-ticket-generator`                     | ai-ticket-generator                                                                                                                                                                                                                 | Dev-time CLI                                                                | Stays separate.                                                                                       |
| `@eristack/local-monorepo-versioning`               | same                                                                                                                                                                                                                                | Standalone tool for consumer monorepos                                      | Stays separate.                                                                                       |

**Layer-name caveat.** `primitives`, `business`, `platform` look like the old layer folders. They are chosen here because in _this_ repo they coincide with real peer-footprint boundaries, not because layers are inherently meaningful. If Stage 2 finds a better cut by measuring consumer imports, use it.

### 4.2a Vendor and anti-bloat rules (owner directive)

Packages split by **responsibility**, never by umbrella context. Each package states its responsibility in one sentence; if it cannot, it is too broad.

1. **One package per responsibility. One subpath per vendor.** Twilio, Vonage, WABA all live as subpaths of `@eristack/messaging`; Stripe and Xendit as subpaths of `@eristack/payments`. A new vendor is a new subpath, never a new package.
2. **Prefer no SDK at all.** The existing drivers already do this: all 7 `comms` vendors call plain `fetch`, `stripe` takes an injected client, `xendit` takes an injected callback (W8). Keep that pattern. Where an SDK is unavoidable (today only `@aws-sdk/*` for S3), it is an optional peer used by **one vendor subpath**, and one vendor's SDK *family* (e.g. `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner`) counts as one. Importing `comms/twilio` must never pull another vendor's SDK. A declared peer that the code never imports (today `stripe`) is removed; a vendor that needs an injected client documents it in the driver type, not in `peerDependencies`.
3. **A shared driver port lives in the package root** (`CommsDriver`, `PaymentDriver`). Vendor subpaths only implement it.
4. **Admission rule:** a vendor subpath is added when a real consumer needs it, not speculatively. Retire vendor subpaths no consumer imports.
5. **Size budget, enforced in `tooling/checks`:** each consolidated package gets a dist-size ceiling set in Stage 3 from measured numbers. W8 shows vendor drivers are tiny (comms: 7 vendors total ~15 KB ESM; all 10 vendor subpaths across three packages ~23 KB). Size is dominated by adapters (`drizzle`, `express`, `nest`) and `/backseat` subpaths (file-manager `backseat` is 44 KB CJS, the largest entry). So the budget guards adapter and backseat growth, not vendors; dropping unused `/backseat` subpaths (D4) is the biggest size lever. The largest primitive group today is 4.6 MB; no responsibility package may exceed the largest existing group without an owner-approved decision.
6. **Subpath ceiling:** more than about 8 vendor subpaths in one package triggers a review for a split by sub-responsibility (for example `comms/email` vs `comms/messaging`), not an automatic new package.

### 4.3 What this removes

- ~60 fewer trusted-publisher records, publishes, and Version PR entries.
- Peer-range cohort juggling between most packages (they become same-package).
- The `pnpm-workspace` overrides used to keep workspace-linked optional peers.
- Most of the "optional peer not installed in CI" class of failure, because the spine becomes one package.

### 4.4 Backseat: shrink it to what is actually used (owner direction + W5 finding)

**Owner intent (stated):** backseat exists to make local prototyping fast while staying easy to mirror to a real backend. Minimize or abandon.

**W5 finding (FACT, `out-W5-consumers.md`):** in `tiga-sekawan-erp`, backseat is **not** only a prototype. It is in production code: `packages/workshop` boots the Express backend through `@eristack/backseat/workshop` and `/express`; `packages/db` builds its document store on `BackseatStore`, `TransactionalStore`, `createDrizzleBackseatStore`, `createBackseatDocumentTables`, and `BackseatVersionConflictError`; and `apps/web` uses `/react` and `/client`. 44 imports of the root alone, plus 14 spine packages' `/backseat` subpaths are consumed. Backseat is also the consumer's persistence port and error contract.

**So "abandon" is not free.** The honest picture is that backseat bundles two different things:

| Part | What it is | Evidence of use |
| --- | --- | --- |
| **A. Store and contract layer** | `BackseatStore`, `TransactionalStore`, version-conflict and error envelope, Drizzle store and tables, list execution | Heavily used in production by Tiga (`packages/db`, `workshop`, `api`). |
| **B. In-browser prototype engine** | IndexedDB store, in-browser REST routing, `seeds`, `workshop` boot, devtools | Used for Horizon A mockups and by `apps/web`; this is the part the owner wants minimized. |

**Decision (RECOMMENDATION, pending owner):**

1. **Freeze part B.** No new features, no new `/backseat` subpaths on any package.
2. **Keep part A, but under a name and home that say what it is.** It is a document-store port plus error contract, not "backseat". Candidate home: `runtime` (store port, conflict errors) with the Drizzle store beside the other Drizzle subpaths. Stage 2 decides placement.
3. **Break the cycle by direction.** Part A is a dependency of the spine, never the reverse: the spine's `/backseat` adapters stay as the only code that imports it. Seeds (part B) stop importing spine packages.
4. **Part B moves out of the consolidated spine** into a standalone dev tool (or is archived once Tiga stops needing the in-browser mockup path).
5. **Do not port the 14 packages' `/backseat` + `/backseat/store` subpaths blindly.** Port a subpath only if a consumer imports it. W5 shows Tiga uses at least abac, pbac, rbac, jwt-auth, doc-number, epoch, file-manager, data-grid backseat subpaths (workshop), so those stay; Stage 2 lists the rest by usage and drops the unused ones.

Effect: the cycle disappears, the unused backseat subpaths and ~5 dead peers are removed, and Tiga's persistence path keeps working because part A survives.

Open for owner: confirm the A/B split, and whether part B is still wanted for Horizon A mockups.

### 4.4a Migration stance (owner directive: no nonsense)

The priority is the new structure. We are not Laravel or TanStack; we do not owe a long compatibility story.

1. New packages are the only place for new work. Old packages get **no new features**.
2. At cutover, each old package gets a **final release** that is `npm deprecate`d with a message naming the new package/subpath. Heavy incentive to move, no shims, no codemod, no compatibility test suite, no wide-range shim policy.
3. **One mapping table** (`old name -> new package/subpath`) is kept, because it is needed anyway to retarget Intent skills, recipes, and `#upgrading-eristack`. An AI agent can migrate a consumer from that table.
4. Old packages may be removed entirely later. No schedule is promised.

Withdrawn from earlier drafts: generated shims, identity/contract suite, soft install notices, permanent old-name support.

### 4.5 Costs (explicit, not hidden)

1. **Coupled versioning.** A breaking change in one subpath bumps the whole package. On `0.x` this is mostly cosmetic; Changesets still records per-area notes.
2. **Migration for existing consumers** (for example Tiga Sekawan). Per §4.4a: deprecate old names, migrate consumers once from the mapping table. Real consumers are few; no compatibility machinery.
3. **Intent skills and `AGENTS.md` mapping change.** Skills are currently keyed per package (`@eristack/money#money-amounts`). They become `@eristack/primitives#money-amounts`. `pnpm sync` and the generated block must follow. Low risk, wide blast radius in docs.
4. **Per-subpath peer discipline.** Every subpath must import only its own optional peers. Needs a lint check in `tooling/checks`.
5. **Tree-shaking guarantees.** Requires ESM, `"sideEffects": false`, one entry per subpath. Install size grows; runtime size does not.

---

## 5. Decision B: stop using layer folders as architecture

**FACT.** Consumers never see `packages/primitive/...`; they install by npm name.
**INFERENCE.** The layer folders encode no enforced dependency rule, so they function as labels.
**RECOMMENDATION.**

- Keep a layer _rule_ only where it prevents damage: primitives must not import platform, UI must not import server. Enforce it as a `tooling/checks` rule on subpath imports. Do not enforce it by directory shape.
- After consolidation the repo layout follows the published packages (`packages/primitives/src/money/...`), not the old layers.

---

## 6. Decision C: resource identity without a registry

`source-brainstorm.md` §9–10 wants canonical resource identities independent of npm names. That is worth keeping, but needs no new infrastructure.

**RECOMMENDATION.** A resource is a **subpath plus metadata**, with a stable id such as `primitives:money` or `platform:pbac/express`.

- The metadata already largely exists: `recipes.yaml`, the generated catalog, Intent skill front matter, `exports` maps, `planning/backlog.yaml`.
- Stage 3 should unify these into **one machine-readable resource index generated in `pnpm sync`**. No server. No CLI. Static JSON in the published `ai-knowledge` package.
- The id is stable across package renames. If packages are later consolidated again or split, the mapping table absorbs the change.

This delivers "unified discovery" and "canonical identity" from `source-brainstorm.md` at a small fraction of the cost.

---

## 7. Deferred machinery, with explicit triggers

Nothing from `source-brainstorm.md` is deleted. These items are **parked** until a measured trigger fires.

| Deferred item (`source-brainstorm.md` ref)                      | Build it only if...                                                                                                                              |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Eristack Registry (§11)                             | The static resource index (Decision C) can't answer a real discovery query consumers or agents actually make.                                    |
| Eristack CLI (§12)                                  | At least three consumers need to scaffold or materialize source (not just install packages).                                                     |
| Eristack lockfile and two-stage resolution (§14–15) | Source distribution of correctness-critical resources is _actually required_ by a consumer, which this review advises against.                   |
| Source-first for UI (§6.2, §16)                     | A consumer wants to own and customize UI source. Then ship it as a plain shadcn-style JSON registry over `@eristack/ui`, no new package manager. |
| Consumer-side compilation (§18)                     | Same trigger as source distribution. Never for money, tax, ledger, QUPS, auth.                                                                   |
| Multi-language support (§19–20)                     | A concrete non-TypeScript resource exists. Today there is none.                                                                                  |
| Independent repos (§8)                              | A team/ownership boundary requires it. Today there is one maintainer; a monorepo is correct.                                                     |

The two-stage handover diagram in `source-brainstorm.md` §14 is a good design **if** source distribution ever becomes necessary. It is preserved there and not reproduced here.

---

## 8. Release model (adjacent but urgent)

**RECOMMENDATION.**

1. **Now:** replace the broken `NPM_TOKEN`; re-run failed Release (band-aid, human step).
2. **Then:** move to **npm Trusted Publishing**, remove `NPM_TOKEN`. With consolidation this is ~10 records, not ~70. _Do not bulk-configure 70 records and then consolidate._ Consolidate first when possible.
3. **Visibility:** add `workflow_dispatch` to `release.yml` for manual retry, and document in `CONTRIBUTING.md` that "CI green" does not mean "released", or add a final release job to CI so it shows on the commit.
4. **First publish of any _new_ package name still needs a bootstrap publish before trust can be set.** Consolidation creates ~10 new names. Plan this explicitly (see migration, §9).

---

## 9. Migration outline (for Stage 4 to detail)

1. Freeze package additions; no new packages during migration.
2. Build the consolidated packages in the monorepo; old packages stay untouched until cutover.
3. Bootstrap-publish each new name once (human, token); then configure trusted publishing on the new names only (about a dozen, not seventy).
4. Switch the monorepo's internal imports and `apps/web` to the new names.
5. Migrate known consumers (Tiga Sekawan first) using the mapping table.
6. Final-release and `npm deprecate` each old package with a pointer to the new name.
7. Update Intent skills, recipes, `AGENTS.md`, README table, `sync`, and `#upgrading-eristack` from the mapping table.
8. Archive old package directories once nothing in the monorepo references them.

Acceptance gate for every step: `pnpm check:all` green, `exports` and `publish-deps` checks green, and a smoke import of one subpath per new package from a clean install.

## 10. Planning sequence (kept from `source-brainstorm.md`, shortened)

The original defines about 700 lines of stage detail (`source-brainstorm.md` §7). The structure is sound. Compressed:

| Stage                   | Purpose                                                                                                                                       | Output                               |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| 0. Recon                | Verify section 2 facts; inventory real consumer imports (Tiga Sekawan etc.); measure per-package size and peer footprint                      | Stage 0 report: facts, risk register |
| 1. Problem framing      | Confirm section 2.5 (actual vs perceived problems)                                                                                            | Short problem statement              |
| 2. Options and evidence | Test Decision A grouping against real import graphs. Decide cycle option (4.4). Compare consolidation vs status quo vs original registry plan | Decision records (ADRs)              |
| 3. Standards            | Package naming, subpath conventions, peer rules, resource id scheme (Decision C)                                                              | Written standards plus lint checks   |
| 4. Migration design     | Section 9 detailed per package                                                                                                                | Dependency-ordered work list         |
| 5. Implementation specs | Per-task acceptance criteria for implementation agents                                                                                        | Specs                                |
| 6. Review gates         | Architecture review before each wave merges                                                                                                   | Gate checklist                       |

Owner decision points: end of Stage 2 (accept grouping and cycle option) and end of Stage 4 (approve migration).

**Rule carried over unchanged:** the planner does not implement; implementation agents do not redesign.

---

## 11. Stage 0 assignment (immediate)

Read-only. No code or config changes.

1. Re-verify section 2 with commands. Record the commands.
2. For each package: published size (`npm pack --dry-run`), subpath count, peer set.
3. Build the **internal import graph at subpath level** (not package level). This is the evidence that confirms or revises the grouping in 4.2.
4. List which old package names the real consumer(s) import, and how many.
5. Document the backseat cycle precisely (which files, which direction). Decide among 4.4 options with that evidence.
6. Estimate the trusted-publishing and bootstrap-publish effort for the proposed package count.
7. Initial risk register, with owner and mitigation for each item.
8. Output: `planning/reorg/stage-0/report.md`.

---

## 12. Decision log

**Governance (owner, 2026-12-19):** the planner decides technical matters. Ongoing consumer projects (Tiga Sekawan etc.) are **reference only** and are not touched during planning. The owner may override business-related decisions in a **polish phase** after planning completes and before any execution starts.

| ID | Decision | Status | Basis |
| --- | --- | --- | --- |
| D1 | Consolidate ~70 packages into ~12 by responsibility, keep every current package as a subpath (§4) | Decided | Stage 0 report |
| D2 | `platform` splits into `access`, `runtime`, `comms`, `payments`, `files`; vendors are subpaths with anti-bloat rules (§4.2, §4.2a) | Decided (owner agreed) | Owner + F3 |
| D3 | No shims, no compatibility suite; deprecate old names at cutover, one mapping table (§4.4a) | Decided (owner) | Owner |
| D4 | Backseat splits into **A** (store and contract layer) and **B** (in-browser engine). A moves into `runtime` as `runtime/store` and `runtime/store/drizzle`. B stays a standalone, frozen dev tool that depends on `runtime/store`, never the reverse. Seeds importing spine packages stay in B or are dropped. The 14 packages' `/backseat` + `/backseat/store` subpaths are ported only if a consumer imports them (W5 evidence), otherwise dropped | Decided (planner) | W3 + W5: A is production infrastructure, B matches the owner's "prototyping" intent |
| D5 | `data-grid` and `epoch` live in `runtime` | Decided (planner) | W5 co-usage: both used with jwt-auth, doc-number, rbac in 10-11 files; they are service-runtime concerns, not policy |
| D6 | `@eristack/drizzle` and `drizzle-kit-helpers` stay a separate `@eristack/drizzle` package at the top of the graph | Decided (planner) | W1: it requires peers on access, runtime and business packages; folding it into any one of them would create a cycle |
| D7 | No independent versioning of core primitives; coupled versioning inside a group is accepted | Decided (planner) | `0.x`, one maintainer; Changesets still records per-area notes |
| D8 | Drop UI source-distribution (shadcn-style) from the plan unless a consumer asks | Decided (planner) | Hypothetical (§7 trigger) |
| D9 | Registry, CLI, second lockfile, consumer-side compilation remain parked (§7) | Decided | Stage 0 report §3 |
| D12 | Backseat split assigned (see `out-W7-mapping.yaml`): **A** (kept in runtime) = ports, drizzle, adapters, client, express, nest -> `@eristack/runtime/store[/...]`. **B** (frozen dev tool, depends on A only) = root engine, react, seeds, store (IndexedDB), testing, workshop. Root's 56 names split in Stage 3 | Decided | W6a, W3 |
| D13 | Backseat adapter subpaths reverse direction: every surviving `<pkg>/backseat[/store]` moves into `@eristack/backseat/modules/<pkg>[/store]` (backseat depends on peers, never the reverse; removes the cycle at its root). 4 dropped outright: financial-ledger, stock-movement, valuations, payment-manager (no importers, about 246 KB) | Decided | W11, W3 |
| D14 | Backseat root split: A=24 names to `runtime/store`, B=30 to `@eristack/backseat`. `BACKSEAT_PACKAGE` -> B (deprecated), `BackseatSnapshot` -> A | Decided | W13 |
| D15 | `jwt-auth`: confine `data-grid` to new `./session-grid` subpath (M effort); make `zod` peer optional (S). Required for `access` to stay below `runtime` | Decided | W10 |
| D16 | Size budget Option A first (warn 12 KB, fail 32 KB per ESM entry; `ai-knowledge` `.` waived), Option B (attributed) deferred until tsup metafile exists. Peer lint rules (a)-(d) adopted in a new `tooling/checks/peers.mjs` with a baseline file ratcheting today's violations (a:3, b:5, c:1, d:8) | Decided | W12 |
| D17 | Group packages consumed by subpath only; 21 cross-package duplicate export names confirmed, so no group barrel, ever | Decided | W13 |
| D18 | Group package `comms` renamed `@eristack/messaging` (the old name `@eristack/comms` already exists on npm as a different package, and `messaging/comms` would be confusing). New group packages live in `packages/groups/<group>/` (layer folders are not architecture, D5/§5). Old package dirs are removed once their source moves (old versions stay on npm, tag `old-structure-final`) | Decided | owner direction, W13 |
| D10 | `opinion` moves from `runtime` to `business` (it is the ERP route table over pbac, data-grid, doc-transitions). Breaks the runtime -> access -> runtime cycle (`opinion`->`pbac`, `jwt-auth`->`data-grid`). Group graph must stay acyclic: primitives <- runtime <- access <- business <- drizzle, ui above | Decided | W9 |
| D11 | P-a..P-d peer rules are not enforced as written: `react` peers on package roots are accepted (optional peer); `jwt-auth` `zod` required is to be made optional or documented in Stage 2 | Decided | W9 |

Open, not blocking: exact subpath names inside each package (Stage 3); per-package size budgets (Stage 3).

## 13. Governing principle (revised)

> Fix the cause, not the symptom. Prefer fewer published units with fine-grained subpaths over new infrastructure that manages fragmentation. Spend architectural complexity only when a measured trigger fires. Keep package-management work with pnpm, Git, and npm. Centralize the reasoning; verify everything.

`source-brainstorm.md` asked for an approach where implementers do not have to discover the architecture. That goal stands. The revision adds a corollary: **neither should the architecture be larger than the problem it solves.**
