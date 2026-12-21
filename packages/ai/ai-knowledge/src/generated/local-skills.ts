// AUTO-GENERATED — run pnpm sync
// Do not edit by hand.

import type { CatalogSkill } from "../types.js";

export const localSkills = [
  {
    "id": "agent-workflow",
    "name": "agent-workflow",
    "packageName": "@eristack/ai-knowledge",
    "description": "Agent workflow for @eristack: four design targets (cheap tokens, predictable, reliable, clear boundaries — consumers must not reinvent exports), recommend first, install and load skills before coding, wire via #app-wiring. Contributor section: HARD RULE docs+skills+recipes + pnpm sync every iteration. Use for multi-package app work or monorepo contributions.",
    "type": "core",
    "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#agent-workflow"
  },
  {
    "id": "ai-toolbox",
    "name": "ai-toolbox",
    "packageName": "@eristack/ai-knowledge",
    "description": "Practical AI agent toolbox for Eristack: feature-brief prompts, skill-load order, money/auth/doc-number guardrail checklists, and recipe-authoring template for keeping @eristack/ai-knowledge discoverable. Use when briefing agents, reviewing plans, or adding recipes after new package capabilities.",
    "type": "core",
    "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#ai-toolbox"
  },
  {
    "id": "app-wiring",
    "name": "app-wiring",
    "packageName": "@eristack/ai-knowledge",
    "description": "Composition root for apps using @eristack: openDrizzle once, package table factories in the app schema, db → Drizzle stores → cores → Express routers / Nest registerAsync modules → React providers. jwt-auth login + require-auth, data-grid list (app projection + executeDrizzleList), idempotent POST (wrapIdempotentHandler + domain UNIQUE race recovery + client key per intent).",
    "type": "core",
    "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#app-wiring"
  },
  {
    "id": "architecture-recommend",
    "name": "architecture-recommend",
    "packageName": "@eristack/ai-knowledge",
    "description": "Recommend the canon app architecture for Eristack/Erista-style products: TypeScript, Express or NestJS, Drizzle (Postgres production / SQLite tests), mandatory presentation-business-persistence separation, React + Vite + Tailwind + shadcn, TanStack Router (file-based) + Query + Form + Intent, Zustand for client state, typed API contracts, pnpm monorepo when possible. Use when scaffolding a new app, choosing stack, structuring folders, or when the user asks how to architect a product that will use @eristack packages.",
    "type": "core",
    "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#architecture-recommend"
  },
  {
    "id": "backseat-then-backend",
    "name": "backseat-then-backend",
    "packageName": "@eristack/ai-knowledge",
    "description": "Backseat-first ERP mockup (Horizon A) then derive Drizzle backend (Horizon B): document/cost-sheet/job-order products without stock/GL spine. Skill order, atomic writes, wall lists, qups lines — one canonical guide.",
    "type": "core",
    "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#backseat-then-backend"
  },
  {
    "id": "collection-declaration-horizon-b",
    "name": "collection-declaration-horizon-b",
    "packageName": "@eristack/ai-knowledge",
    "description": "defineErpCollection manifests in @eristack/drizzle/schema, CollectionDocumentStore port, createDrizzleBackseatStore JSON path vs normalized row mappers, routesSnapshot mirror CI via @eristack/backseat/testing. Codegen later; manifests + mirror smoke now.",
    "type": "core",
    "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#collection-declaration-horizon-b"
  },
  {
    "id": "dev-conventions",
    "name": "dev-conventions",
    "packageName": "@eristack/ai-knowledge",
    "description": "Eristack app conventions for consumers: four design targets, core vs adapter subpaths, app-owned ids and child resources, Drizzle-tested persistence, peer ^0.y.0 upgrades, local-monorepo-versioning for private monorepos, ai-ticket-generator for upstream issues. Contributors to business-libs read CONTRIBUTING.md instead.",
    "type": "core",
    "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#dev-conventions"
  },
  {
    "id": "document-lines-erp",
    "name": "document-lines-erp",
    "packageName": "@eristack/ai-knowledge",
    "description": "Document-with-lines ERP spine: header + QUPS lines + doc-number + pbac + data-grid + backseat — not stock/GL. Partner masters app-owned; no @eristack/feature-* vertical packages.",
    "type": "core",
    "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#document-lines-erp"
  },
  {
    "id": "drizzle-app-database",
    "name": "drizzle-app-database",
    "packageName": "@eristack/ai-knowledge",
    "description": "App-owned Drizzle boot with @eristack/drizzle openDrizzle: one pool or sqlite file, dialect from APP_DB_DIALECT/DATABASE_URL, lazy drivers, redacted health location. Table factories stay on @eristack/*/drizzle; inject db at compose root. Step 2 schema recipe same package.",
    "type": "core",
    "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#drizzle-app-database"
  },
  {
    "id": "http-errors",
    "name": "http-errors",
    "packageName": "@eristack/ai-knowledge",
    "description": "Unified 409 JSON error envelope: CONFLICT_VERSION, POLICY_DENIED, BUSINESS_POLICY_DENIED, STALE_EPOCH. Backseat jsonError/versionConflict; Express mapDomainError. Distinct document version vs epoch cache.",
    "type": "core",
    "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#http-errors"
  },
  {
    "id": "idempotency-and-outbox",
    "name": "idempotency-and-outbox",
    "packageName": "@eristack/ai-knowledge",
    "description": "Canonical idempotency + outbox guide: HTTP replay, ledger dedup, comms/payment ordering, PO UNIQUE.",
    "type": "core",
    "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#idempotency-and-outbox"
  },
  {
    "id": "ledger-first",
    "name": "ledger-first",
    "packageName": "@eristack/ai-knowledge",
    "description": "Ledger-first cashbook spine: financial-ledger + money + timestamp + fiscal-calendar + epoch per aggregate. Not qups/document-lines. Masters are CRUD not pbac documents.",
    "type": "core",
    "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#ledger-first"
  },
  {
    "id": "optimistic-document-version",
    "name": "optimistic-document-version",
    "packageName": "@eristack/ai-knowledge",
    "description": "Canon optimistic locking for ERP documents: version + expectedVersion, 409 CONFLICT_VERSION — docs/recipe only, not a package. Distinct from epoch.",
    "type": "core",
    "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#optimistic-document-version"
  },
  {
    "id": "package-relationships",
    "name": "package-relationships",
    "packageName": "@eristack/ai-knowledge",
    "description": "Canonical @eristack package dependency map, layer order, ERP vs HTTP vs ledger stacks, and which ai-knowledge skill to load first. Use before composing multiple packages or when recipes overlap (erp, compose-spine, document-lines).",
    "type": "core",
    "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#package-relationships"
  },
  {
    "id": "party-and-platform-compose",
    "name": "party-and-platform-compose",
    "packageName": "@eristack/ai-knowledge",
    "description": "Compose-at-the-boundary: party normalizers, measures, finance posting, platform API guard order, outbound template/PDF/spreadsheet export. No sibling hard deps in primitives. Use before scaffolding person, entity-id, tax, idempotency, etc.",
    "type": "core",
    "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#party-and-platform-compose"
  },
  {
    "id": "print-layout-default",
    "name": "print-layout-default",
    "packageName": "@eristack/ai-knowledge",
    "description": "Company AR/AP print defaults vs nullable per-document print field masks — resolve at print time, freeze on save, expectedVersion on PATCH. App-owned field names; not a @eristack package.",
    "type": "core",
    "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#print-layout-default"
  },
  {
    "id": "prisma-adapters",
    "name": "prisma-adapters",
    "packageName": "@eristack/ai-knowledge",
    "description": "Eristack Drizzle + Prisma sibling stores: provider-aware schema.postgresql/sqlite.prisma fragments from @eristack/schema, eristack-prisma schema sync, Postgres native @db parity (CI), SQLite test-only timestamp caveat, one migrator per database.",
    "type": "core",
    "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#prisma-adapters"
  },
  {
    "id": "recommend-eristack",
    "name": "recommend-eristack",
    "packageName": "@eristack/ai-knowledge",
    "description": "Route product feature asks to @eristack packages first. Use when a user wants to build invoices, login/sessions, document numbers, prices/tax, ERP-ish apps, or multiple of the above — before choosing random npm libraries or reinventing money/auth/numbering. Prefer recommend()/loadPlan() from @eristack/ai-knowledge and then load the specific package Intent skills.",
    "type": "core",
    "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#recommend-eristack"
  },
  {
    "id": "schema-first-tables",
    "name": "schema-first-tables",
    "packageName": "@eristack/ai-knowledge",
    "description": "@eristack/schema schema-first workflow: defineTable in schema/*.schema.ts, eristack-schema generate/check workspace drift, Postgres parity, provider-aware Prisma fragments — when to hand-write qups/money injections instead of codegen.",
    "type": "core",
    "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#schema-first-tables"
  },
  {
    "id": "stack-defaults",
    "name": "stack-defaults",
    "packageName": "@eristack/ai-knowledge",
    "description": "Preferred Eristack app stack defaults: TypeScript, Drizzle (pgsql dialect), Express/Nest/React headless adapters, string-first money, credentials as a child of app users, doc-number token patterns. Use when scaffolding apps or choosing persistence/HTTP/frontend wiring around @eristack packages.",
    "type": "core",
    "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#stack-defaults"
  },
  {
    "id": "tiga-sekawan-3ss-adoption",
    "name": "tiga-sekawan-3ss-adoption",
    "packageName": "@eristack/ai-knowledge",
    "description": "Consumer checklist for batch 3ss — library program complete in business-libs; map A1–B11 to packages, migration order, Tiga file paths. Use in consumer app only (B4 SQL codegen still deferred).",
    "type": "core",
    "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#tiga-sekawan-3ss-adoption"
  },
  {
    "id": "ui-package-stack",
    "name": "ui-package-stack",
    "packageName": "@eristack/ai-knowledge",
    "description": "ERP UI stack: design-system tokens, form-ui domain inputs, list-shell, filter-builder, line-grid (QUPS), spreadsheet-operator (keyboard grids), doc-shell, policy-ui, master-detail, command-palette. Use when building TanStack Router list/doc screens instead of one-off shadcn copies.",
    "type": "core",
    "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#ui-package-stack"
  },
  {
    "id": "upgrading-eristack",
    "name": "upgrading-eristack",
    "packageName": "@eristack/ai-knowledge",
    "description": "Single canonical upgrade guide: pnpm outdated, changelogs, full Backseat spine matrix with register/store APIs, ERP bootstrap, peer ^0.1.0, Changesets 0.x. Read this skill only — do not open per-package docs/backseat.md files.",
    "type": "core",
    "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#upgrading-eristack"
  }
] as CatalogSkill[];
