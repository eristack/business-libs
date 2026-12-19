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
| `@eristack/business`                                | qups, tax, rounding-policy, doc-number, doc-transitions, financial-ledger, stock-movement, valuations, hash-chained-ledger                                                                                                          | Money-driven business logic; consistent peer set (`money`, `drizzle-orm`)   | Fold `primitives` in as a hard dependency, not a peer.                                                |
| `@eristack/platform`                                | abac, pbac, rbac, jwt-auth, oauth, api-key, epoch, idempotency, outbox, comms, file-manager, payment-manager, health, rate-limit, data-grid, opinion, rest, logger, vercel-adapters, pdf-render, spreadsheet-render, email-template | Server platform; shared peers (`express`, `nest`, `drizzle-orm`)            | Peer set is wide. All server peers optional.                                                          |
| `@eristack/drizzle`                                 | drizzle, drizzle-kit-helpers                                                                                                                                                                                                        | App boot and DB tooling; DB-driver peers                                    | May stay one package or fold into `platform/drizzle`. OPEN.                                           |
| `@eristack/ui`                                      | design-system, form-ui, line-grid, list-shell, filter-builder, doc-shell, master-detail, multitab, command-palette, policy-ui, spreadsheet-operator, feedback                                                                       | React-only, mutually chained already                                        | Tailwind/CSS exports preserved as subpaths.                                                           |
| `@eristack/registries` (or one package per dataset) | iso-3166, unlocode, id-wilayah                                                                                                                                                                                                      | Datasets, size-driven                                                       | **`id-wilayah` (~8 MB) must not ride along with `primitives`.** Per-dataset packages are safer; OPEN. |
| `@eristack/backseat`                                | backseat                                                                                                                                                                                                                            | Browser engine, own lifecycle                                               | See 4.4 on the cycle.                                                                                 |
| `@eristack/ai-knowledge`                            | ai-knowledge                                                                                                                                                                                                                        | Dev-time knowledge + Intent skills                                          | Stays separate. Not an app dependency.                                                                |
| `@eristack/ai-ticket-generator`                     | ai-ticket-generator                                                                                                                                                                                                                 | Dev-time CLI                                                                | Stays separate.                                                                                       |
| `@eristack/local-monorepo-versioning`               | same                                                                                                                                                                                                                                | Standalone tool for consumer monorepos                                      | Stays separate.                                                                                       |

**Layer-name caveat.** `primitives`, `business`, `platform` look like the old layer folders. They are chosen here because in _this_ repo they coincide with real peer-footprint boundaries, not because layers are inherently meaningful. If Stage 2 finds a better cut by measuring consumer imports, use it.

### 4.3 What this removes

- ~60 fewer trusted-publisher records, publishes, and Version PR entries.
- Peer-range cohort juggling between most packages (they become same-package).
- The `pnpm-workspace` overrides used to keep workspace-linked optional peers.
- Most of the "optional peer not installed in CI" class of failure, because the spine becomes one package.

### 4.4 What it does NOT fix by itself: the backseat cycle

If `backseat` stays separate from the spine that registers into it, the cycle remains. Three options, for Stage 2 to choose between:

1. **Invert the dependency.** `backseat` exposes a small registration interface (`Backseat`, `registerRoute`); spine packages import _only types_ from it and never the reverse. Seeds in `backseat` that pull in `pbac/backseat` move to the spine. _Cheapest, lowest coupling. Leading candidate._
2. **Fold `backseat` into `@eristack/platform`** as `platform/backseat`. Cycle disappears; backseat is no longer independently versioned.
3. **Keep as-is** with the ambient/paths stub currently committed. It works but is a workaround.

### 4.4a Distributor principle (owner directive, binding on all stages)

> A consumer who changes nothing must keep working and keep receiving fixes. A consumer who wants to migrate must be able to do so mechanically, without needing to understand how.

This turns "shims" from a courtesy into a designed deliverable. Requirements:

1. **Old names never disappear.** No unpublish. No removal date. Old names stay installable and importable indefinitely.
2. **Old names keep receiving fixes without being republished.** Each old package becomes a generated thin shim whose only dependency is the new package, and whose entry points re-export the matching subpath (`@eristack/money` -> `@eristack/primitives/money`). Fixes ship in the new package; the shim picks them up through its dependency range.
   - Shims are **generated** from one mapping table (`old name -> new package/subpath`), never hand-written.
   - Shim dependency ranges need a deliberate policy. On `0.x`, caret ranges (`^0.1.0`) stop at the next minor, which would silently strand shim users. OPEN: use a wide range (e.g. `>=0.1.0 <1`) and commit to keeping old-name subpath APIs stable inside the compat window, versus republishing shims on every new package minor. Planner leans toward the wide range plus a contract test (item 5), because republishing ~60 shims per release recreates the pain this plan removes.
3. **No double-instance hazard.** A consumer with both `@eristack/money` (shim) and `@eristack/primitives` installed must resolve to **one** copy of the code. Shims must re-export, never copy. Contract test: `import { Money } from "@eristack/money"` and from `@eristack/primitives/money` are the same object.
4. **Migration is automatic and optional.**
   - A codemod rewrites imports and `package.json` entries from old names to new ones, driven by the same mapping table. Idempotent, dry-run by default, safe on partially migrated code.
   - The shim's `package.json` carries a `deprecated`-style notice, **soft only**: a one-line install-time message pointing at the codemod command. No runtime console noise, no failing builds.
   - The mapping table also feeds `@eristack/ai-knowledge` (`#upgrading-eristack` skill), so a consumer's AI agent can perform the migration without human research.
5. **Compatibility is tested, not assumed.** A contract test suite imports every old name and every exported symbol through the shim and asserts it equals the new location. It runs in `pnpm check:all`. A new-package change that would break an old-name import fails CI.
6. **Shims are frozen artifacts.** They are published once per mapping change, with a one-time human bootstrap publish (token), because trusted publishing cannot be configured for a name that does not exist yet. After that they need republishing only when the mapping changes, so they do **not** add ~60 permanent entries to the release train. Whether they also need trusted-publisher records is OPEN; if they never republish, they may not.
7. **Breaking changes in new packages respect the compat window.** Removing or reshaping a subpath that has an old-name alias requires a decision record. Otherwise the alias must keep working.

What the principle costs: one mapping table, one generator, one codemod, one contract suite. All small, all mechanical, all well-suited to cheaper workers once specified. Full design is a Stage 3/4 deliverable.

### 4.5 Costs (explicit, not hidden)

1. **Coupled versioning.** A breaking change in one subpath bumps the whole package. On `0.x` this is mostly cosmetic; Changesets still records per-area notes.
2. **Migration for existing consumers** (for example Tiga Sekawan). Governed by the distributor principle (§4.4a): permanent generated shims, an optional codemod, no forced migration. Stage 0 still counts which old names real consumers import, now to size the contract suite and prioritize codemod cases, not to set a sunset date.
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
2. Build target packages **alongside** old ones; old names re-export from new (shim) so both resolve to the same code.
3. Bootstrap-publish new names; configure trusted publishing on them.
4. Switch the monorepo's internal imports to new names; keep shims published.
5. Generate and publish the frozen shims from the mapping table (§4.4a). Soft install-time notice only; **no `npm deprecate`** that hard-warns, no removal date.
6. Ship the codemod and the contract suite; wire the suite into `pnpm check:all`.
7. Update Intent skills, recipes, `AGENTS.md`, README table, `sync`, and the `#upgrading-eristack` skill (mapping table drives it).
8. Shims are never removed. Revisit only if the contract suite becomes a real maintenance burden, by owner decision.

Acceptance gate for every step: `pnpm check:all` green, `exports` and `publish-deps` checks green, contract suite green (every old name resolves to the identical object as its new location), and consumer smoke import of at least one old name and one new name.

---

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

## 12. Open questions for the owner

1. **Which consumers exist and which old names do they import?** No longer sets a shim end date (shims are permanent, §4.4a). Sizes the contract suite and codemod priorities.
1a. **Shim range policy:** wide range plus contract tests (leading) vs republishing shims every new-package minor. Needs owner choice at the Stage 2 gate.
2. **Is independent versioning of any core primitive actually valued?** If `money` must be able to ship a fix without bumping `primitives`, Decision A weakens for that package.
3. **Is per-dataset packaging acceptable for registries?** Recommended yes, because of `id-wilayah` size.
4. **Appetite for the backseat cycle resolution: invert (4.4.1) vs fold (4.4.2)?**
5. **Is a UI source-distribution (shadcn-style) use case real, or hypothetical?** If hypothetical, drop it from the plan.

---

## 13. Governing principle (revised)

> Fix the cause, not the symptom. Prefer fewer published units with fine-grained subpaths over new infrastructure that manages fragmentation. Spend architectural complexity only when a measured trigger fires. Keep package-management work with pnpm, Git, and npm. Centralize the reasoning; verify everything.

`source-brainstorm.md` asked for an approach where implementers do not have to discover the architecture. That goal stands. The revision adds a corollary: **neither should the architecture be larger than the problem it solves.**
