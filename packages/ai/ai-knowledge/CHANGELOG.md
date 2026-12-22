# @eristack/ai-knowledge

## 0.1.31

### Patch Changes

- f17d249: Route "start a new ERP" to `@eristack/cli#cli-init` and browser smoke tests to `@eristack/qa#qa-setup` in the package-relationships guide.

## 0.1.30

### Patch Changes

- 02f7c19: Adds the `multi-tenant-workspaces` and `qa-web-app` recipes, so agents are routed to `@eristack/runtime#tenancy-core` and `@eristack/qa#qa-setup`, and updates the package map and catalog for `@eristack/qa`.

## 0.1.29

### Patch Changes

- 61c5552: Adds the schema-first tables guide, Prisma adapter recipes and skills, and updates the package map for @eristack/schema.

## 0.1.28

### Patch Changes

- f16b1a9: Postal-address recipe pairs address shape with iso-3166 assigned codes, and package-relationships says to call normalizeAlpha2 first.
- ea4e6c2: Catalog `generatedAt` is a content hash of the package rows, and skill authoring no longer tells agents to pin `library_version`.
- 80efd85: Every recipe rationale names its primary Intent skill (`Load @eristack/<pkg>#<skill>`), and catalog sync rejects a recipe that omits it.
- fab9873: Guides and skills use the new monorepo commands (`pnpm check`, `pnpm sync`) and drop the retired `@eristack/ai-dev` and `@eristack/ai-workflow` from recipes and the toolbox decision tree.

  The `dev-conventions` guide and skill now cover app (consumer) conventions only — design targets, adapter subpaths, testing, upgrades, upstream tickets; monorepo contributor rules moved to the business-libs `CONTRIBUTING.md`.

  New `#app-wiring` guide and skill: the complete composition root (one Drizzle DB, package stores, jwt-auth, data-grid lists, idempotent creates) for Express, Nest, and React, with a recipe for "wire the app" asks.

## 0.1.27

### Patch Changes

- faef5d9: Document multitab per-tab TanStack Router search in ui-package-stack, recipes, and 3ss adoption checklist.

## 0.1.26

### Patch Changes

- ba515f7: Document when to use @eristack/local-monorepo-versioning vs Changesets in dev-conventions and stack-defaults.

## 0.1.25

### Patch Changes

- b745510: Agensi-ready skill pack and routing fixes.

  - `recommend()` scores each goal by its best matching trigger, so plain "login" routes to `jwt-auth-sessions` instead of OAuth; match quality now outweighs recipe priority.
  - Fixed guide examples: tax/rounding/business-calendar methods live on `createTaxRegistry()` / `createRoundingPolicyRegistry()` / `createBusinessCalendar()`, `assertPeriodOpen(period)` takes one argument, valuations use `createValuationEngine`.
  - Removed references to unpublished packages and replaced recipe ids written as skill anchors with loadable skills.
  - Skills now tell agents to install matched `@eristack/*` packages rather than re-implement them.
  - New `agensi:pack` / `agensi:release` scripts build a validated, `eristack-`-prefixed skill pack for the Agensi marketplace.

## 0.1.24

### Patch Changes

- 327fcf0: Stabilization batch (release with train, not per iteration): recommend skill trim, cross-cutting skills single-source.

## 0.1.23

### Patch Changes

- 759dc09: 3ss: adoption checklist, package-relationships rows, B4/drizzle/print guides, program closure.
- bfd90d2: Add indonesia-admin-divisions recipe and package-relationships row for @eristack/id-wilayah.

## 0.1.22

### Patch Changes

- 1153779: Recipe `file-upload-s3`, document-lines attachments, package-relationships, recommend hard rule (file-manager inline GET), and dev-conventions: vitest unit tests import `../src` — not `@eristack/pkg/subpath` through dist (CI flake).

## 0.1.21

### Patch Changes

- 899beb6: Catalog `@eristack/spreadsheet-operator`: spreadsheet-keyboard-operator recipe, ui-package-stack ADR, package-relationships / document-lines rows.

## 0.1.20

### Patch Changes

- d2a6f24: Add idempotency-and-outbox canonical guide and recipes for ledger/outbox train; file-manager clientUploadId and Backseat PO demo notes.

## 0.1.19

### Patch Changes

- 4c501b9: Add Resend trigger to comms-email-sms-whatsapp recipe.

## 0.1.18

### Patch Changes

- d69c4b5: Add ui-package-stack guide, skill, and ERP UI recipes.

## 0.1.17

### Patch Changes

- ca8355c: Add fraction recipe, narrow Wave 13 compose triggers (zero overlap budget), and catalog sync.

## 0.1.16

### Patch Changes

- baa8a95: Catalog and recipes: payment-manager, oauth, comms, payment-gateway-stripe-xendit, oauth-sso-google-oidc, comms-email-sms-whatsapp, package-relationships.

## 0.1.15

### Patch Changes

- fdf828b: Add `file-upload-s3` recipe and catalog entries for `@eristack/file-manager`. Extend `dev-conventions` with the new-package shipping checklist (package docs, recipes, `apps/web` ecosystem/products, `docs:sync`). Update `upgrading`, `document-lines-erp` (attachments + IndexedDB row), and mirrored site guides.

## 0.1.14

### Patch Changes

- a3cdd7b: Add ledger-first canonical guide, household-ledger recipe, and `recommend({ product: 'document-lines-erp' })` profile filtering.

## 0.1.13

### Patch Changes

- Add package-relationships guide, recipe dedupe, catalog test, backseat-then-backend bootstrap alignment (registerHorizonDocumentSpine), and upgrading §5.1.2 changeset sync playbook.

## 0.1.12

### Patch Changes

- b793eed: Add doc-transitions and opinion recipes, upgrading testing/zod guide, and recommend disambiguation tests.

## 0.1.11

### Patch Changes

- 294445c: Add `loadPlan()` `canonicalSkills` merge, `http-errors` 409 canon guide/skill, trimmed recommend catalog, and expanded recipe triggers. Sync generated catalog and local-skills.

## 0.1.10

### Patch Changes

- 294445c: Add canonical guides and site docs: `backseat-then-backend`, `document-lines-erp`, `optimistic-document-version`. Add matching recipes. Update `erp-modules` rationale to deprioritize stock/GL for document ERPs; remove procurement-spine artifacts.

## 0.1.9

### Patch Changes

- 54e2430: Add package design targets to agent-workflow and dev-conventions. Update line-pricing-qups and data-grid-lists recipes (and catalog skill descriptions) for QUPS_TRUTH_MODES, amount-only form validators, and decimal/money list field types so consumers discover the new exports. Add timestamp-persist recipe.

## 0.1.8

### Patch Changes

- 641854e: Add timestamp-instant and timestamp-wall recipes; catalog sync for @eristack/timestamp.

## 0.1.7

### Patch Changes

- c6cf43f: Document Zod 4-only stack default; update `money-persist` and `line-pricing-qups` recipes for money adapter and qups column conventions.

## 0.1.6

### Patch Changes

- 237f114: Add `@eristack/epoch` to catalog, `epoch-cache-invalidation` recipe, upgrading Backseat matrix row, and AGENTS intent entries.
- 7847ca5: Add MIT license: root `LICENSE`, per-package `LICENSE` in publish tarball, and `"license": "MIT"` in `package.json`.

## 0.1.5

### Patch Changes

- 525f3b3: Add canonical upgrade guide (`knowledge/upgrading.md`): full Backseat spine matrix, ERP bootstrap, peers, Changesets — one file for agents (not eleven stubs). `upgrading-eristack` skill, publish gate (`pnpm exports:check`), docs-depth-tokens hard rule. Per-package `docs/backseat.md` redirect + deltas.

## 0.1.4

### Patch Changes

- 525f3b3: Add consumer upgrade guide (`knowledge/upgrading.md`, site docs), `upgrading-eristack` Intent skill, `eristack-upgrade` recipe, and Backseat peer/changelog guidance in dev-conventions, stack-defaults, and checklists. Regenerated catalog and recipes.

## 0.1.3

### Patch Changes

- 696954f: Add seven-layer taxonomy (infrastructure, ui, features), scaffold `@eristack/backseat` and `@eristack/multitab`, site roadmap pages, and sync ai-knowledge catalog to 16 sibling packages.

## 0.1.2

### Patch Changes

- 9c3ef3d: Refresh agent knowledge for release: catalog includes ledger family packages, docs+skills hard-rule for every iteration, and Intent skill metadata aligned to the package version. Skills ship inside this npm package — they are not versioned or published separately.

## 0.1.1

### Patch Changes

- eca41d2: Add hash-chained ledger service and stock / financial / valuation capability packages.

## 0.1.0

### Minor Changes

- 7db29a1: Initial release of `@eristack/ai-knowledge`: recommend/loadPlan API, Intent skills for routing and agent workflow, hand-authored recipes, and generated catalog sync from sibling packages.
