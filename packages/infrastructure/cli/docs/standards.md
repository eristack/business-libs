---
title: Standards
description: Mandatory ERP standards rendered from erp-standards.yaml — id, rule, packages, skills, and doctorCheck. App-supplied ids are text; library-generated ids are UUID v7.
---

# Standards

Source: `packages/infrastructure/cli/standards/erp-standards.yaml` (version `2026.12`, kind `erp`). Standards are never asked as questions. `plan --json` includes each standard's `id`, `title`, `rule`, and `packages`.

Each `doctorCheck` below is the check text recorded on that standard.

## Id rule

App-supplied ids (valuation layer ids, ledger entry ids, profile ids, anything a caller passes in) are `text`. Ids the library generates are native `uuid` (UUID v7 from `@eristack/primitives/entity-id`).

Ids are text for app-supplied values and uuid v7 for library-generated ids. Never serial, identity, gen_random_uuid(), or ad hoc crypto.randomUUID() as the app source of truth for surrogate keys.

| Kind | Storage |
| --- | --- |
| App-supplied | `text` |
| Library-generated | UUID v7 (`uuid-v7`) |

## multi-currency-money

**Multi-currency money.** Every amount is a decimal string with a currency; JS number math is forbidden; FX pairs and per-currency rounding policy are explicit.

- **packages:** `@eristack/primitives/money`, `@eristack/primitives/currency-pair`, `@eristack/business/rounding-policy`
- **skills:** `@eristack/primitives#money-amounts`, `@eristack/primitives#money-ledger`, `@eristack/primitives#money-adapters`, `@eristack/primitives#currency-pair-core`, `@eristack/business#rounding-policy-core`
- **doctorCheck:** Fail if production TypeScript constructs money with a numeric literal, calls Number() or parseFloat() on an amount field, or stores amount columns as float/real/double. Require Money.of / Money.ofMinor (or money drizzle/zod adapters) on amount paths. FX rate tables key on formatPairKey from currency-pair. Rounding at ledger/API boundaries goes through createRoundingPolicyRegistry / Rounding.currencyDefault.

## time-model

**Time model.** Business times use instant or wall timestamps; fiscal periods and business days are first-class, not raw Date or server timezone.

- **packages:** `@eristack/primitives/timestamp`, `@eristack/primitives/fiscal-calendar`, `@eristack/primitives/business-calendar`
- **skills:** `@eristack/primitives#timestamp-core`, `@eristack/primitives#timestamp-adapters`, `@eristack/primitives#fiscal-calendar-core`, `@eristack/primitives#business-calendar-core`
- **doctorCheck:** Fail if due/ETD/schedule fields are stored as naive Date or as a single timestamptz with no wall/instant kind. Require timestamp adapters on SQL columns and REST/zod wire types. Posting paths that close books must call findPeriodForDate / assertPeriodOpen. Holiday/working-day maths must go through createBusinessCalendar, not ad hoc weekend checks.

## uuid-v7-ids

**UUID v7 ids.** Surrogate primary keys the library generates are UUID v7; serial and identity columns are forbidden.

- **packages:** `@eristack/primitives/entity-id`
- **skills:** `@eristack/primitives#entity-id-core`
- **doctorCheck:** Fail if a generated or app table uses serial, bigserial, GENERATED AS IDENTITY, or gen_random_uuid() as the PK default. Require entityIdColumn (Drizzle) or the Prisma uuid fragment, and generateEntityId / entityIdFactory before insert when the id is omitted. App-supplied ids stay text (see top-level ids note).

## schema-first-tables

**Schema-first tables.** Library and app tables are generated from definitions; drift fails the build.

- **packages:** `@eristack/schema`, `@eristack/schema/db`
- **skills:** `@eristack/schema#schema-core`, `@eristack/schema#schema-cli`, `@eristack/ai-knowledge#schema-first-tables`
- **doctorCheck:** Require schema/*.schema.ts (or the app equivalent) plus eristack-schema generate/check in package scripts. Fail if generated Drizzle tables or Prisma fragments were hand-edited, or if eristack-schema check is missing from CI. Postgres parity is part of the same check when the dialect is pgsql.

## document-numbering

**Document numbering.** Document numbers come from per-branch, per-year sequences allocated atomically in the database.

- **packages:** `@eristack/business/doc-number`, `@eristack/business/doc-number/drizzle`
- **skills:** `@eristack/business#doc-number-core`, `@eristack/business#doc-number-adapters`
- **doctorCheck:** Fail if invoice/order numbers are built from id slices, Date.now(), or an in-process counter. Require createDocNumber with FormatStore + SequenceStore on the primary ORM, next() inside the insert transaction, and peekNext / preview for non-mutating previews. Memory sequence stores must not appear outside tests.

## document-lines

**Document lines.** Quantity, price, discount, and tax maths live in one calculator shared by form and server.

- **packages:** `@eristack/business/qups`, `@eristack/business/tax`
- **skills:** `@eristack/business#qups-core`, `@eristack/business#qups-line`, `@eristack/business#qups-adapters`, `@eristack/business#tax-core`, `@eristack/ai-knowledge#document-lines-erp`
- **doctorCheck:** Fail if line totals are computed with JS number arithmetic or a second hand-rolled calculator. Require calculateLine / patchLine (or PricingLine) on form recalc and on the server before persist. Tax codes resolve through createTaxRegistry or buildTaxCatalog. Drizzle line tables inject qupsLineColumns / withQupsColumns when the documents module is installed.

## document-lifecycle

**Document lifecycle.** Status transitions are registered policies, not scattered if statements.

- **packages:** `@eristack/business/doc-transitions`, `@eristack/access/pbac`
- **skills:** `@eristack/business#doc-transitions-core`, `@eristack/access#pbac-core`, `@eristack/access#pbac-adapters`
- **doctorCheck:** Fail if PATCH action handlers switch on status with ad hoc if/else and never call pbac.authorize / documents.transitions. Require registered policies whose graphs come from doc-transitions presets (publication, decision, journal, lock, outstanding) or an explicit equivalent. Denied transitions return 409 BUSINESS_POLICY_DENIED.

## optimistic-locking

**Optimistic locking.** Every mutable document carries version; PATCH sends expectedVersion; a mismatch is 409 CONFLICT_VERSION.

- **packages:** _none_
- **skills:** `@eristack/ai-knowledge#optimistic-document-version`
- **doctorCheck:** Fail if a mutable header (or independently PATCHed 1:1 child) has no integer version column starting at 1. Fail if PATCH handlers ignore expectedVersion or return a generic 409 without error.code CONFLICT_VERSION. Epoch is not a substitute for version.

## error-envelope

**One error envelope.** Structured errors use the shared JSON envelope; 409 codes are CONFLICT_VERSION, POLICY_DENIED, BUSINESS_POLICY_DENIED, and STALE_EPOCH.

- **packages:** `@eristack/access/abac`, `@eristack/access/pbac`, `@eristack/runtime/epoch`
- **skills:** `@eristack/ai-knowledge#http-errors`
- **doctorCheck:** Fail if HTTP error bodies omit { error: { code, message } }. Fail if 409 responses use a single generic code. Require the four 409 codes above to be distinct in the mapper. Clients must branch on error.code, not status alone.

## auth-and-roles

**Auth and roles.** Sign-in is jwt-auth with refresh rotation; credentials are a child of app users; authorization starts with RBAC.

- **packages:** `@eristack/access/jwt-auth`, `@eristack/access/jwt-auth/drizzle`, `@eristack/access/rbac`, `@eristack/access/rbac/drizzle`
- **skills:** `@eristack/access#jwt-auth-core`, `@eristack/access#jwt-auth-adapters`, `@eristack/access#rbac-core`, `@eristack/access#rbac-adapters`
- **doctorCheck:** Fail if the app invents a second users model for credentials, stores refresh tokens in plaintext, or uses a memory credential/refresh/RBAC store outside tests. Require registerCredentials against app users.id, refresh rotation, and createRbac with a durable store. PBAC for document state is covered by document-lifecycle; ABAC is a decision, not this standard.

## idempotent-writes

**Idempotent writes.** Mutating routes honour Idempotency-Key; side effects leave through the transactional outbox.

- **packages:** `@eristack/runtime/idempotency`, `@eristack/runtime/idempotency/drizzle`, `@eristack/runtime/outbox`, `@eristack/runtime/outbox/drizzle`
- **skills:** `@eristack/runtime#idempotency-core`, `@eristack/runtime#idempotency-adapters`, `@eristack/runtime#outbox-core`, `@eristack/ai-knowledge#idempotency-and-outbox`
- **doctorCheck:** Fail if POST/PATCH/DELETE handlers skip wrapIdempotentHandler (or the Nest equivalent) and have no domain UNIQUE on the idempotency key. Fail if email, payment, or webhook side effects are sent inside the request without createOutbox enqueue in the same transaction. Memory idempotency stores must not appear outside tests.

## list-and-cache

**List and cache correctness.** Lists filter, sort, and page on the server, including decimal amounts; cache freshness uses epoch versions.

- **packages:** `@eristack/runtime/data-grid`, `@eristack/runtime/data-grid/drizzle`, `@eristack/runtime/epoch`, `@eristack/runtime/epoch/drizzle`
- **skills:** `@eristack/runtime#data-grid-core`, `@eristack/runtime#data-grid-adapters`, `@eristack/runtime#epoch-core`, `@eristack/runtime#epoch-adapters`
- **doctorCheck:** Fail if list handlers build WHERE/ORDER BY from raw query params, or sort money/decimal columns with Number(). Require createDataGrid + executeDrizzleList (or executePrismaList) with type decimal or money on amount fields. After writes that change list membership, require epoch.bump / bumpMany. STALE_EPOCH is the 409 when a client epoch is behind.

## party-data

**Party data.** Addresses, phones, emails, contacts, countries, and units of measure are normalised at the API boundary.

- **packages:** `@eristack/primitives/address`, `@eristack/primitives/phone`, `@eristack/primitives/email-address`, `@eristack/primitives/contact`, `@eristack/iso-3166`, `@eristack/primitives/uom`
- **skills:** `@eristack/primitives#address-core`, `@eristack/primitives#phone-core`, `@eristack/primitives#email-address-core`, `@eristack/primitives#contact-core`, `@eristack/iso-3166#iso-3166-core`, `@eristack/primitives#uom-core`, `@eristack/ai-knowledge#party-and-platform-compose`
- **doctorCheck:** Fail if partner/user write paths persist raw phone, email, or country strings without normalizeE164, normalizeEmail, and normalizeAlpha2. Addresses go through normalizeAddress after the country code is assigned. Contact lists go through normalizeContactList. Quantity conversion uses uom string amounts, not float factors.

## operations

**Operations.** The API emits structured logs, exposes liveness and readiness, and rate-limits at the edge.

- **packages:** `@eristack/runtime/logger`, `@eristack/runtime/health`, `@eristack/runtime/rate-limit`
- **skills:** `@eristack/runtime#logger-core`, `@eristack/runtime#health-core`, `@eristack/runtime#rate-limit-core`
- **doctorCheck:** Require createLogger (JSON-lines) on the API process, /health (or equivalent) wired to createHealthRegistry with a DB ping, and createRateLimiter on public and partner routes. Fail if production logging is console.log of unstructured strings only, or if readiness ignores the database.

## layering

**Layering.** Presentation calls business, business calls persistence; typed contracts sit at the boundary; lint enforces the direction.

- **packages:** _none_
- **skills:** `@eristack/ai-knowledge#architecture-recommend`, `@eristack/ai-knowledge#app-wiring`
- **doctorCheck:** Require the monorepo shape apps/api, packages/domain, packages/db, packages/contracts (apps/web omitted only for API-only). Fail if apps/web or apps/api import packages/db, if packages/domain imports Express/Nest/React request objects, or if packages/contracts is missing. ESLint import/no-restricted-paths (or equivalent) must encode the same rule.

## durable-by-default

**Durable by default.** Production persistence is Postgres through the primary ORM; SQLite is for tests; memory stores stay in tests.

- **packages:** `@eristack/drizzle`, `@eristack/prisma`
- **skills:** `@eristack/drizzle#drizzle-core`, `@eristack/ai-knowledge#drizzle-app-database`, `@eristack/prisma#prisma-core`, `@eristack/ai-knowledge#prisma-adapters`, `@eristack/ai-knowledge#stack-defaults`
- **doctorCheck:** Fail if production code imports createMemory*Store or a /testing subpath. Fail if production DATABASE_URL / dialect is sqlite. Require openDrizzle or openPrisma once at boot, package tables in the app schema, and one migrator. When a sibling ORM is generated, it reads and writes the same tables; it does not own migrations.

## i18n-and-testing

**i18n and testing.** Message catalogs ship English and Indonesian; unit tests run on Vitest; CI runs the generated workflow.

- **packages:** _none_
- **skills:** `@eristack/ai-knowledge#stack-defaults`, `@eristack/ai-knowledge#dev-conventions`
- **doctorCheck:** Require locales/en and locales/id (or equivalent catalogs) with matching keys. Extra locales from the project decision are additive. Require vitest in package scripts and .github/workflows/ci.yml that install, schema-check, typecheck, test, and boot the API. Fail if the default locale is missing either en or id.
