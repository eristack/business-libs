// AUTO-GENERATED — run pnpm --filter @eristack/ai-knowledge sync
// Do not edit by hand.

import type { KnowledgeCatalog } from "../types.js";

export const catalog = {
  "generatedAt": "cb80620f1c4417ac",
  "packages": [
    {
      "name": "@eristack/access",
      "version": "0.1.2",
      "description": "Access group: RBAC, ABAC, PBAC, JWT auth, OAuth, and API keys — identity and authorization subpaths",
      "slug": "access",
      "adapters": [
        "abac",
        "abac/express",
        "abac/nest",
        "abac/react",
        "abac/testing",
        "api-key",
        "jwt-auth",
        "jwt-auth/client",
        "jwt-auth/drizzle",
        "jwt-auth/express",
        "jwt-auth/nest",
        "jwt-auth/prisma",
        "jwt-auth/prisma/schema.postgresql.prisma",
        "jwt-auth/prisma/schema.sqlite.prisma",
        "jwt-auth/react",
        "jwt-auth/rest",
        "jwt-auth/session-grid",
        "jwt-auth/testing",
        "jwt-auth/zod",
        "oauth",
        "oauth/client",
        "oauth/drizzle",
        "oauth/express",
        "oauth/nest",
        "oauth/prisma",
        "oauth/prisma/schema.postgresql.prisma",
        "oauth/prisma/schema.sqlite.prisma",
        "oauth/provider",
        "oauth/rest",
        "oauth/testing",
        "oauth/zod",
        "pbac",
        "pbac/express",
        "pbac/nest",
        "pbac/react",
        "pbac/testing",
        "rbac",
        "rbac/drizzle",
        "rbac/express",
        "rbac/nest",
        "rbac/prisma",
        "rbac/prisma/schema.postgresql.prisma",
        "rbac/prisma/schema.sqlite.prisma",
        "rbac/react",
        "rbac/testing"
      ],
      "skills": [
        {
          "id": "abac-adapters",
          "name": "abac-adapters",
          "packageName": "@eristack/access",
          "description": "@eristack/access/abac adapters: express createRequirePolicy, nest AbacModule + AbacGuard + RequirePolicy + AbacContextFactory, react usePolicy. Use when wiring attribute policy checks into HTTP/UI shells.",
          "type": "adapter",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/access#abac-adapters"
        },
        {
          "id": "abac-core",
          "name": "abac-core",
          "packageName": "@eristack/access",
          "description": "Pure @eristack/access/abac: createAbac, registerPolicy, evaluate/authorize, attrs helpers — attribute-based policies (algorithms with arguments → boolean). Use for per-user limits and scopes (e.g. max book value) beyond boolean RBAC.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/access#abac-core"
        },
        {
          "id": "api-key-core",
          "name": "api-key-core",
          "packageName": "@eristack/access",
          "description": "@eristack/access/api-key generateApiKey (prefix_secret + public keyId), hashApiKey (peppered SHA-256), verifyApiKey (constant-time, never throws) — partner/B2B machine credentials for /partner routes. App owns the api_keys table (keyId + hash, never the key). Guard order: rate-limit → api-key → idempotency. Not human login (@eristack/access/jwt-auth) or OAuth clients (@eristack/access/oauth/provider).",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/access#api-key-core"
        },
        {
          "id": "jwt-auth-adapters",
          "name": "jwt-auth-adapters",
          "packageName": "@eristack/access",
          "description": "@eristack/access/jwt-auth adapters: drizzle pgsql/mysql/sqlite RefreshTokenStore + CredentialStore (jwt_auth_credentials child of users), headless rest login/ sessions, express createJwtAuthRouter, nest JwtAuthModule JwtAuthGuard, client createJwtAuthClient login, react JwtAuthProvider useJwtAuth. Use when wiring persistence or HTTP/frontend shells.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/access#jwt-auth-adapters"
        },
        {
          "id": "jwt-auth-core",
          "name": "jwt-auth-core",
          "packageName": "@eristack/access",
          "description": "Pure @eristack/access/jwt-auth token + credentials lifecycle: createJwtAuth, registerCredentials, login, changePassword, issueTokens, verifyAccessToken, refresh rotation, revoke, CredentialStore, RefreshTokenStore, opaque refresh hashes, family reuse detection. Use when implementing JWT access + refresh and optional username/password without HTTP/DB frameworks.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/access#jwt-auth-core"
        },
        {
          "id": "oauth-client-core",
          "name": "oauth-client-core",
          "packageName": "@eristack/access",
          "description": "@eristack/access/oauth consumer: createOAuthConsumer, PKCE, 17+ IdP drivers (Google, Microsoft, GitHub, Apple, Okta, …), Drizzle pending store. End at jwt-auth.issueTokens.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/access#oauth-client-core"
        },
        {
          "id": "oauth-provider-core",
          "name": "oauth-provider-core",
          "packageName": "@eristack/access",
          "description": "@eristack/access/oauth/provider: registerClient, authorization codes, PKCE token exchange, opaque access tokens for partner APIs — user must already be logged in via jwt-auth.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/access#oauth-provider-core"
        },
        {
          "id": "pbac-adapters",
          "name": "pbac-adapters",
          "packageName": "@eristack/access",
          "description": "@eristack/access/pbac adapters: express createRequireBusinessPolicy (409 on deny), nest PbacModule + PbacGuard + RequireBusinessPolicy, react useBusinessPolicy. Use when wiring document software policies into HTTP/UI shells.",
          "type": "adapter",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/access#pbac-adapters"
        },
        {
          "id": "pbac-core",
          "name": "pbac-core",
          "packageName": "@eristack/access",
          "description": "Pure @eristack/access/pbac: createPbac, registerPolicy, check/authorize, documents helpers — software/business policies over document state (usually not per-user). Use for rules like PO outstanding must be > 0 before goods receipt.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/access#pbac-core"
        },
        {
          "id": "rbac-adapters",
          "name": "rbac-adapters",
          "packageName": "@eristack/access",
          "description": "@eristack/access/rbac adapters: drizzle createRbacTables + createDrizzleRbacStore (pgsql/mysql/sqlite), express createRequirePermission, nest RbacModule + RbacGuard + RequirePermission, react useCan. Use when wiring RBAC persistence or HTTP/UI shells.",
          "type": "adapter",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/access#rbac-adapters"
        },
        {
          "id": "rbac-core",
          "name": "rbac-core",
          "packageName": "@eristack/access",
          "description": "Pure @eristack/access/rbac: createRbac, definePermission, defineRole, assignRole, grantPermission, can/canAny/canAll/authorize — boolean role-based permissions hanging off app subjects. Use for who-can-do-what without attributes or document policies.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/access#rbac-core"
        }
      ]
    },
    {
      "name": "@eristack/ai-ticket-generator",
      "version": "0.1.3",
      "description": "Generate bug and suggestion reports for @eristack packages — GitHub issue bodies, optional portable markdown, feasibility gates, and agent handoff checklists",
      "slug": "ai-ticket-generator",
      "adapters": [],
      "skills": [
        {
          "id": "ai-ticket-bug",
          "name": "ai-ticket-bug",
          "packageName": "@eristack/ai-ticket-generator",
          "description": "Generate a portable @eristack bug ticket (logs, scenario, repro, fix plan, agent handoff) as a markdown file the user can send to maintainers. Use when a consumer hits a package bug or wants a fixer-upper file for support.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ai-ticket-generator#ai-ticket-bug"
        },
        {
          "id": "ai-ticket-suggest",
          "name": "ai-ticket-suggest",
          "packageName": "@eristack/ai-ticket-generator",
          "description": "Turn a user feature idea into a portable @eristack suggestion ticket with feasibility (possible/partial/unlikely/needs-decision) and an implementation sketch for maintainers/agents. Use when a consumer proposes a change.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ai-ticket-generator#ai-ticket-suggest"
        }
      ]
    },
    {
      "name": "@eristack/backseat",
      "version": "0.1.14",
      "description": "Frontend mock backend engine: in-browser REST server with pluggable store, controllers, TanStack DB collections, and classic TanStack Query hooks",
      "slug": "backseat",
      "adapters": [
        "db",
        "db/react",
        "devtools-plugin",
        "modules/abac",
        "modules/abac/store",
        "modules/data-grid",
        "modules/data-grid/store",
        "modules/doc-number",
        "modules/doc-number/store",
        "modules/epoch",
        "modules/epoch/store",
        "modules/file-manager",
        "modules/file-manager/store",
        "modules/hash-chained-ledger",
        "modules/hash-chained-ledger/store",
        "modules/jwt-auth",
        "modules/jwt-auth/store",
        "modules/pbac",
        "modules/pbac/store",
        "modules/qups",
        "modules/qups/store",
        "modules/rbac",
        "modules/rbac/store",
        "react",
        "seeds",
        "store",
        "testing",
        "workshop"
      ],
      "skills": [
        {
          "id": "backseat-core",
          "name": "backseat-core",
          "packageName": "@eristack/backseat",
          "description": "@eristack/backseat: frontend-first in-browser REST engine — flexible registerRoute controllers, registerAction, splat paths, IndexedDB store, BackseatDevtools. Memory store for tests only. Agents peek at handlers/snapshots when backend is built later.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/backseat#backseat-core"
        },
        {
          "id": "backseat-db",
          "name": "backseat-db",
          "packageName": "@eristack/backseat",
          "description": "@eristack/backseat/db: TanStack DB collections wired to the Backseat engine — backseatCollectionOptions sync + optimistic mutations, createBackseatDb, queryBackseatCollectionOptions for TanStack Query apps, subscribe-driven resync, and @eristack/backseat/db/react live queries.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/backseat#backseat-db"
        }
      ]
    },
    {
      "name": "@eristack/business",
      "version": "0.1.2",
      "description": "Business domain group: QUPS pricing, tax, doc numbers, ledgers, valuations, ERP route table — consume by subpath only",
      "slug": "business",
      "adapters": [
        "doc-number",
        "doc-number/client",
        "doc-number/drizzle",
        "doc-number/express",
        "doc-number/nest",
        "doc-number/prisma",
        "doc-number/prisma/schema.postgresql.prisma",
        "doc-number/prisma/schema.sqlite.prisma",
        "doc-number/react",
        "doc-number/rest",
        "doc-number/testing",
        "doc-number/zod",
        "doc-transitions",
        "financial-ledger",
        "financial-ledger/drizzle",
        "financial-ledger/prisma",
        "financial-ledger/prisma/schema.postgresql.prisma",
        "financial-ledger/prisma/schema.sqlite.prisma",
        "financial-ledger/testing",
        "hash-chained-ledger",
        "hash-chained-ledger/drizzle",
        "hash-chained-ledger/prisma",
        "hash-chained-ledger/prisma/schema.postgresql.prisma",
        "hash-chained-ledger/prisma/schema.sqlite.prisma",
        "hash-chained-ledger/testing",
        "opinion",
        "opinion/express",
        "opinion/nest",
        "opinion/openapi",
        "qups",
        "qups/drizzle",
        "qups/prisma",
        "qups/prisma/schema.postgresql.prisma",
        "qups/prisma/schema.sqlite.prisma",
        "qups/testing",
        "rounding-policy",
        "stock-movement",
        "stock-movement/drizzle",
        "stock-movement/prisma",
        "stock-movement/prisma/schema.postgresql.prisma",
        "stock-movement/prisma/schema.sqlite.prisma",
        "stock-movement/testing",
        "tax",
        "valuations",
        "valuations/drizzle",
        "valuations/prisma",
        "valuations/prisma/schema.postgresql.prisma",
        "valuations/prisma/schema.sqlite.prisma",
        "valuations/testing"
      ],
      "skills": [
        {
          "id": "doc-number-adapters",
          "name": "doc-number-adapters",
          "packageName": "@eristack/business",
          "description": "@eristack/business/doc-number adapters: drizzle FormatStore + SequenceStore (doc_number_formats / doc_number_sequences), rest format CRUD + preview, express createDocNumberRouter, nest DocNumberModule, client createDocNumberClient, react DocNumberProvider / useDocNumberFormats. Use when persisting formats or wiring format-configuration HTTP/frontend shells; app injects db + docNumber.",
          "type": "adapter",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/business#doc-number-adapters"
        },
        {
          "id": "doc-number-core",
          "name": "doc-number-core",
          "packageName": "@eristack/business",
          "description": "Pure @eristack/business/doc-number: token patterns ({YYYY}/{YY}/{MM}/{DD}/{SEQ:n}), formatDocumentNumber, parseDocumentNumber, createDocNumber, registerFormat, updateFormat, listFormats, getFormatById, next, peekNext, preview, ResetPeriod, FormatStore, SequenceStore, Incrementer, memory stores. Use for document numbers without HTTP or Drizzle.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/business#doc-number-core"
        },
        {
          "id": "doc-transitions-core",
          "name": "doc-transitions-core",
          "packageName": "@eristack/business",
          "description": "@eristack/business/doc-transitions preset status graphs (publication, decision, journal, lock, outstanding) for pbac documents.transitions(). Use instead of copy-paste status tables when wiring ERP document PATCH actions.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/business#doc-transitions-core"
        },
        {
          "id": "financial-ledger-adapters",
          "name": "financial-ledger-adapters",
          "packageName": "@eristack/business",
          "description": "@eristack/business/financial-ledger/drizzle re-exports the hash-chained-ledger store. Load @eristack/business/hash-chained-ledger#hash-chained-ledger-adapters for that contract; this skill is the GL post() wiring.",
          "type": "adapter",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/business#financial-ledger-adapters"
        },
        {
          "id": "financial-ledger-core",
          "name": "financial-ledger-core",
          "packageName": "@eristack/business",
          "description": "@eristack/business/financial-ledger: createFinancialLedger post/list/snapshot/verify by accountId+currency with @eristack/primitives/money. Default store is Drizzle — memory is tests only.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/business#financial-ledger-core"
        },
        {
          "id": "hash-chained-ledger-adapters",
          "name": "hash-chained-ledger-adapters",
          "packageName": "@eristack/business",
          "description": "@eristack/business/hash-chained-ledger/drizzle: createHashChainedLedgerTables + createDrizzleLedgerStore. Use for durable chains on Postgres (Vercel).",
          "type": "adapter",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/business#hash-chained-ledger-adapters"
        },
        {
          "id": "hash-chained-ledger-core",
          "name": "hash-chained-ledger-core",
          "packageName": "@eristack/business",
          "description": "Pure @eristack/business/hash-chained-ledger: createHashChainedLedger with Drizzle store by default, append/snapshot/verify, balance equation, SHA-256 chain. Memory store is unit tests only.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/business#hash-chained-ledger-core"
        },
        {
          "id": "opinion-core",
          "name": "opinion-core",
          "packageName": "@eristack/business",
          "description": "@eristack/business/opinion ERP HTTP route table on @eristack/runtime/rest: options, data-grid, CRUD, PATCH /:id/:action for pbac/doc-transitions. Use when scaffolding document APIs instead of inventing paths per app.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/business#opinion-core"
        },
        {
          "id": "qups-adapters",
          "name": "qups-adapters",
          "packageName": "@eristack/business",
          "description": "Optional @eristack/business/qups/drizzle: qupsLineColumns injected into app detail tables; withQupsColumns from calculateLine for inserts. Profile/line stores only if you need a field catalog — everyday form/BE math uses calculateLine.",
          "type": "adapter",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/business#qups-adapters"
        },
        {
          "id": "qups-core",
          "name": "qups-core",
          "packageName": "@eristack/business",
          "description": "Pure @eristack/business/qups business calculator: calculateLine / patchLine (plain strings for TanStack Form + BE), Qups 2-of-3 SoT, QUPS_TRUTH_MODES, isQupsTruthMode, PricingLine, modifiers, tax. Prefer calculateLine over inventing float qty/price math in UI or SQL.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/business#qups-core"
        },
        {
          "id": "qups-line",
          "name": "qups-line",
          "packageName": "@eristack/business",
          "description": "@eristack/business/qups calculateLine/patchLine/withQupsColumns for form recalculation and BE insert; PricingLine when you already have Money. Use for invoice/order lines in the business layer — not float math in React.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/business#qups-line"
        },
        {
          "id": "rounding-policy-core",
          "name": "rounding-policy-core",
          "packageName": "@eristack/business",
          "description": "@eristack/business/rounding-policy createRoundingPolicyRegistry → roundingFor({ policyId, currency }) resolves named company rounding rules (invoice, tax, payroll) with per-currency overrides to @eristack/primitives/money Rounding operators. Use to round once at posting instead of scale/mode literals in services. Math stays in money; qups/tax outputs are unrounded until this is applied.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/business#rounding-policy-core"
        },
        {
          "id": "stock-movement-adapters",
          "name": "stock-movement-adapters",
          "packageName": "@eristack/business",
          "description": "@eristack/business/stock-movement/drizzle re-exports the hash-chained-ledger store. Load @eristack/business/hash-chained-ledger#hash-chained-ledger-adapters for that contract; this skill is the stock append() wiring.",
          "type": "adapter",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/business#stock-movement-adapters"
        },
        {
          "id": "stock-movement-core",
          "name": "stock-movement-core",
          "packageName": "@eristack/business",
          "description": "@eristack/business/stock-movement: locationIdFromParts, createStockMovement append/snapshot/verify on hash-chained qty ledger (lotId, optional ownerId). Default store is Drizzle — never createMemoryLedgerStore in apps.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/business#stock-movement-core"
        },
        {
          "id": "tax-core",
          "name": "tax-core",
          "packageName": "@eristack/business",
          "description": "@eristack/business/tax createTaxRegistry → resolveTaxRate({ code, asOf }) for effective-dated schedules, or buildTaxCatalog / resolveTaxRateFromCatalog / listTaxCodesForPick for flat app masters; applyTaxToAmount(net, rate) returns the unrounded TAX PORTION via @eristack/primitives/money Tax.onExclusive. Snapshot the resolved rate on the line. Jurisdiction rules and rounding stay outside.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/business#tax-core"
        },
        {
          "id": "valuations-adapters",
          "name": "valuations-adapters",
          "packageName": "@eristack/business",
          "description": "@eristack/business/valuations/drizzle re-exports the hash-chained-ledger store and adds layer tables. Load @eristack/business/hash-chained-ledger#hash-chained-ledger-adapters for the chain contract; this skill is qty + value layer wiring.",
          "type": "adapter",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/business#valuations-adapters"
        },
        {
          "id": "valuations-core",
          "name": "valuations-core",
          "packageName": "@eristack/business",
          "description": "@eristack/business/valuations: FIFO/LIFO/FEFO/HIFO/LOFO/movingAverage/weightedAverage/ standardCost/specificIdentification with dual qty/value hash chains. Default stores are Drizzle ledger + Drizzle layers — memory is tests only.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/business#valuations-core"
        }
      ]
    },
    {
      "name": "@eristack/cli",
      "version": "0.1.0",
      "description": "Start and keep an Eristack ERP: questions, plan, init, add, explain, and doctor from a declarative blueprint",
      "slug": "cli",
      "adapters": [
        "node"
      ],
      "skills": [
        {
          "id": "cli-add",
          "name": "cli-add",
          "packageName": "@eristack/cli",
          "description": "Add an offered capability to an existing Eristack app with eristack add. Use after init when the user asks for tenancy, a sign-in extra, ABAC, accounting, inventory, payments, messaging, files, or the QA preset. Foundations (http, orm, frontend, buildOrder) return ADD_NOT_ADDITIVE.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/cli#cli-add"
        },
        {
          "id": "cli-init",
          "name": "cli-init",
          "packageName": "@eristack/cli",
          "description": "Start a new Eristack ERP with @eristack/cli: eristack questions --json, match the user's words to answers, eristack plan to preview, eristack init to write the app, then boot it. On a TTY, init without --answers asks the offered questions. Offers Express or Nest with Drizzle or Prisma, API-only or React (optional Playwright QA preset), documents, accounting, inventory, payments, messaging, files, plus OAuth client, magic link, API keys and ABAC; anything else returns CONSTRAINT_VIOLATED. Use when asked to scaffold, start or create a new ERP or Eristack app.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/cli#cli-init"
        }
      ]
    },
    {
      "name": "@eristack/drizzle",
      "version": "0.1.3",
      "description": "App-owned Drizzle boot (openDrizzle), schema spine helpers, and shared drizzle-kit config fragments for consumer monorepos",
      "slug": "drizzle",
      "adapters": [
        "child-delta",
        "kit-helpers",
        "schema"
      ],
      "skills": [
        {
          "id": "drizzle-core",
          "name": "drizzle-core",
          "packageName": "@eristack/drizzle",
          "description": "@eristack/drizzle app-owned boot: openDrizzle({ schema, migrationsFolder, pool }) → { db, dialect, location, close } with lazy better-sqlite3/pg, APP_DB_DIALECT or DATABASE_URL resolution, migrate per dialect, redacted Postgres URL for health. App calls once — Eristack table packages never open connections. @eristack/drizzle/schema: dialect column helpers + createEristackSpineTables (3ss B3 step 2). @eristack/drizzle/child-delta: sameRow / diffByKey / writeIdDelta / writeParentKeyDelta / writeSingletonDelta — persist only changed child rows.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/drizzle#drizzle-core"
        },
        {
          "id": "drizzle-kit-helpers-core",
          "name": "drizzle-kit-helpers-core",
          "packageName": "@eristack/drizzle",
          "description": "@eristack/drizzle/kit-helpers eristackProdPostgresConfig(schema) / eristackTestSqliteConfig(schema) / defineEristackDrizzleConfig({ dialect, schema, out, dbCredentialsEnv?, migrationsFolder? }) — conventional drizzle-kit configs (postgresql reads DATABASE_URL, sqlite reads SQLITE_URL, separate out folders per dialect) for apps composing Eristack Drizzle tables. Dev-only; URL read from env at call time. Not MySQL.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/drizzle#drizzle-kit-helpers-core"
        }
      ]
    },
    {
      "name": "@eristack/files",
      "version": "0.1.2",
      "description": "Files group: S3 presigned uploads and FileRef (file-manager), HTML→PDF and spreadsheet export drivers (pdf-render, spreadsheet-render)",
      "slug": "files",
      "adapters": [
        "file-manager",
        "file-manager/client",
        "file-manager/drizzle",
        "file-manager/express",
        "file-manager/nest",
        "file-manager/prisma",
        "file-manager/prisma/schema.postgresql.prisma",
        "file-manager/prisma/schema.sqlite.prisma",
        "file-manager/react",
        "file-manager/rest",
        "file-manager/s3",
        "file-manager/testing",
        "file-manager/zod",
        "pdf-render",
        "spreadsheet-render"
      ],
      "skills": [
        {
          "id": "file-manager-adapters",
          "name": "file-manager-adapters",
          "packageName": "@eristack/files",
          "description": "@eristack/files/file-manager adapters: Drizzle tables/store, Prisma createPrismaFileRecordStore (sync schema.postgresql/sqlite.prisma), REST + express createFileManagerRouter, client uploadViaPresign, react FileUploadDropzone and FileManagerDevPanel. Use when wiring S3 uploads in API and Vite apps.",
          "type": "adapters",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/files#file-manager-adapters"
        },
        {
          "id": "file-manager-core",
          "name": "file-manager-core",
          "packageName": "@eristack/files",
          "description": "Pure @eristack/files/file-manager: createFileManager, FileRef JSON for DB columns, presigned upload sessions, server uploadFromServer, resolveDownloadUrl (inline GET by default; pass downloadFilename for S3 attachment disposition), buildObjectKey. S3 via @eristack/files/file-manager/s3. Memory driver tests only.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/files#file-manager-core"
        },
        {
          "id": "pdf-render-core",
          "name": "pdf-render-core",
          "packageName": "@eristack/files",
          "description": "@eristack/files/pdf-render createPdfRenderer(driver).render({ html, title? }) → { bytes, contentType } behind a PdfRenderDriver seam; createStubPdfDriver for tests/Backseat (not a valid PDF). App owns the engine (Puppeteer singleton or Gotenberg HTTP). Use for invoice/delivery-note PDFs rendered in an @eristack/runtime/outbox worker and stored via @eristack/files/file-manager.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/files#pdf-render-core"
        },
        {
          "id": "spreadsheet-render-core",
          "name": "spreadsheet-render-core",
          "packageName": "@eristack/files",
          "description": "@eristack/files/spreadsheet-render workbookFromRows(sheet, columns, string[][]) → SpreadsheetWorkbook; createSpreadsheetRenderer(driver).renderWorkbook(wb, \"csv\" | \"xlsx\") → { bytes, contentType }. Stub driver emits real RFC 4180 CSV (xlsx is a marker); wrap ExcelJS/SheetJS behind the same SpreadsheetRenderDriver for .xlsx. Use for data-grid \"Export\" and report downloads; cells stay strings (money amounts, IDs). Output only — not import, not PDF.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/files#spreadsheet-render-core"
        }
      ]
    },
    {
      "name": "@eristack/id-wilayah",
      "version": "0.1.0",
      "description": "Indonesia official admin division codes — provinces through villages, unit kinds through hamlet, community block, and neighborhood",
      "slug": "id-wilayah",
      "adapters": [
        "bundled",
        "zod"
      ],
      "skills": [
        {
          "id": "id-wilayah-core",
          "name": "id-wilayah-core",
          "packageName": "@eristack/id-wilayah",
          "description": "@eristack/id-wilayah Indonesia official admin division codes (2/4/7/10 digits), bundled registry through villages, unit kinds through hamlet/community block/neighborhood. Use for Indonesian ERP address masters, KTP-style hierarchy pickers, and validating ministry numeric codes — not geocoding or postal validation alone.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/id-wilayah#id-wilayah-core"
        }
      ]
    },
    {
      "name": "@eristack/iso-3166",
      "version": "0.1.0",
      "description": "ISO 3166-1 country codes and ISO 3166-2 subdivision normalization — assigned alpha-2/alpha-3 registry",
      "slug": "iso-3166",
      "adapters": [
        "zod"
      ],
      "skills": [
        {
          "id": "iso-3166-core",
          "name": "iso-3166-core",
          "packageName": "@eristack/iso-3166",
          "description": "@eristack/iso-3166 assigned ISO 3166-1 alpha-2/alpha-3 and ISO 3166-2 subdivision normalization. Use when validating country codes beyond two-letter format — not for postal address shape (address) or port codes (unlocode).",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/iso-3166#iso-3166-core"
        }
      ]
    },
    {
      "name": "@eristack/local-monorepo-versioning",
      "version": "0.1.1",
      "description": "Headless version.lock.json bump math for private pnpm monorepos without Changesets or npm publish",
      "slug": "local-monorepo-versioning",
      "adapters": [
        "node"
      ],
      "skills": [
        {
          "id": "local-monorepo-versioning-core",
          "name": "local-monorepo-versioning-core",
          "packageName": "@eristack/local-monorepo-versioning",
          "description": "@eristack/local-monorepo-versioning planRelease + version.lock.json schema for private pnpm monorepos without Changesets: root advances one step at the batch's largest bump level, independent package semver, releases[] audit trail, validateLock, Node load/save/apply, eristack-version CLI bump/apply/manifest/validate. Not for npm-published @eristack library repos.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/local-monorepo-versioning#local-monorepo-versioning-core"
        }
      ]
    },
    {
      "name": "@eristack/messaging",
      "version": "0.1.2",
      "description": "Outbound messaging: email/SMS/WhatsApp hub with vendor drivers, and logic-free email templates",
      "slug": "messaging",
      "adapters": [
        "comms",
        "comms/drizzle",
        "comms/express",
        "comms/mailgun",
        "comms/meta-whatsapp",
        "comms/nest",
        "comms/postmark",
        "comms/prisma",
        "comms/prisma/schema.postgresql.prisma",
        "comms/prisma/schema.sqlite.prisma",
        "comms/resend",
        "comms/rest",
        "comms/sendgrid",
        "comms/testing",
        "comms/twilio",
        "comms/vonage",
        "comms/zod",
        "email-template"
      ],
      "skills": [
        {
          "id": "comms-adapters",
          "name": "comms-adapters",
          "packageName": "@eristack/messaging",
          "description": "@eristack/messaging/comms adapters: drizzle + prisma stores, express createCommsRouter — POST /send, GET /messages/:id, POST /webhooks/:vendor; Twilio x-twilio-webhook-url header.",
          "type": "adapters",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/messaging#comms-adapters"
        },
        {
          "id": "comms-core",
          "name": "comms-core",
          "packageName": "@eristack/messaging",
          "description": "@eristack/messaging/comms createCommsHub — idempotent email/SMS/WhatsApp sends, vendor drivers, delivery log. Email: SendGrid, Postmark, Mailgun, Resend. Drizzle default; memory drivers tests only.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/messaging#comms-core"
        },
        {
          "id": "email-template-core",
          "name": "email-template-core",
          "packageName": "@eristack/messaging",
          "description": "@eristack/messaging/email-template renderEmailTemplate(template, vars, { escapeHtml? }) and extractTemplateKeys(template) — logic-free {{key}} substitution for tenant-editable transactional email (subject/html/text) rendered in an @eristack/runtime/outbox worker and sent via @eristack/messaging/comms. Missing keys render empty; validate against a per-message-type variable contract on save. Format money/dates in the app before passing vars.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/messaging#email-template-core"
        }
      ]
    },
    {
      "name": "@eristack/payments",
      "version": "0.1.2",
      "description": "Headless payment intents: Stripe/Xendit drivers, Drizzle history, webhooks, REST/Express/client — pairs with payment-instrument",
      "slug": "payments",
      "adapters": [
        "payment-manager",
        "payment-manager/client",
        "payment-manager/drizzle",
        "payment-manager/express",
        "payment-manager/nest",
        "payment-manager/prisma",
        "payment-manager/prisma/schema.postgresql.prisma",
        "payment-manager/prisma/schema.sqlite.prisma",
        "payment-manager/react",
        "payment-manager/rest",
        "payment-manager/stripe",
        "payment-manager/testing",
        "payment-manager/xendit",
        "payment-manager/zod"
      ],
      "skills": [
        {
          "id": "payment-manager-adapters",
          "name": "payment-manager-adapters",
          "packageName": "@eristack/payments",
          "description": "@eristack/payments/payment-manager adapters: drizzle + prisma stores, express createPaymentManagerRouter, stripe/xendit drivers, client, react hooks.",
          "type": "adapters",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/payments#payment-manager-adapters"
        },
        {
          "id": "payment-manager-core",
          "name": "payment-manager-core",
          "packageName": "@eristack/payments",
          "description": "Pure @eristack/payments/payment-manager: createPaymentManager, PaymentDriver, idempotency, webhook handleWebhook, Money JSON amounts. Memory driver tests only.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/payments#payment-manager-core"
        }
      ]
    },
    {
      "name": "@eristack/primitives",
      "version": "0.1.2",
      "description": "Pure TypeScript primitives — money, timestamps, party fields, measures, calendars — import by subpath only",
      "slug": "primitives",
      "adapters": [
        "address",
        "address/zod",
        "business-calendar",
        "business-calendar/zod",
        "checksum",
        "contact",
        "currency-pair",
        "currency-pair/zod",
        "dimension",
        "dimension/zod",
        "email-address",
        "email-address/zod",
        "entity-id",
        "entity-id/drizzle",
        "entity-id/prisma",
        "entity-id/zod",
        "fiscal-calendar",
        "fiscal-calendar/zod",
        "fraction",
        "fraction/zod",
        "geo",
        "geo/zod",
        "money",
        "money/client",
        "money/drizzle",
        "money/express",
        "money/nest",
        "money/prisma",
        "money/react",
        "money/react/fields",
        "money/rest",
        "money/zod",
        "payment-instrument",
        "payment-instrument/express",
        "payment-instrument/zod",
        "percent",
        "percent/react",
        "percent/zod",
        "person",
        "person/zod",
        "phone",
        "phone/zod",
        "timestamp",
        "timestamp/client",
        "timestamp/drizzle",
        "timestamp/express",
        "timestamp/nest",
        "timestamp/prisma",
        "timestamp/react",
        "timestamp/react/fields",
        "timestamp/rest",
        "timestamp/zod",
        "uom",
        "uom/zod"
      ],
      "skills": [
        {
          "id": "address-core",
          "name": "address-core",
          "packageName": "@eristack/primitives",
          "description": "@eristack/primitives/address normalized PostalAddress — trim, format, any two-letter country. Assigned countries: normalizeAlpha2 from @eristack/iso-3166 before normalizeAddress. App owns partner tables; no geocoding.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/primitives#address-core"
        },
        {
          "id": "business-calendar-core",
          "name": "business-calendar-core",
          "packageName": "@eristack/primitives",
          "description": "@eristack/primitives/business-calendar createBusinessCalendar → isBusinessDay / nextBusinessDay / addBusinessDays on YYYY-MM-DD wall dates, plus normalizeWallDate/addWallDays. Use for due dates, SLA deadlines, and posting-date guards; holidays come from an app table. Not instants (@eristack/primitives/timestamp) or fiscal periods (@eristack/primitives/fiscal-calendar).",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/primitives#business-calendar-core"
        },
        {
          "id": "checksum-core",
          "name": "checksum-core",
          "packageName": "@eristack/primitives",
          "description": "@eristack/primitives/checksum sha256Hex, normalizeChecksumHex, checksumEquals — SHA-256 digests for file refs and exports with constant-time compare. Use when storing or verifying a checksum; not for password/API-key hashing or hash-chained ledgers.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/primitives#checksum-core"
        },
        {
          "id": "contact-core",
          "name": "contact-core",
          "packageName": "@eristack/primitives",
          "description": "@eristack/primitives/contact normalizeContactList, primaryContact, CONTACT_ROLES — validate a party's contact channels (role, personId/phone/email, one isPrimary max) as a JSON value on app-owned partner rows. Normalize phone/email upstream with @eristack/primitives/phone / @eristack/primitives/email-address.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/primitives#contact-core"
        },
        {
          "id": "currency-pair-core",
          "name": "currency-pair-core",
          "packageName": "@eristack/primitives",
          "description": "@eristack/primitives/currency-pair normalizeCurrencyPair, formatPairKey (\"USD/IDR\"), invertPair, currencyPairSchema — validate base/quote against the money registry and key FX rate tables canonically. No rates or conversion here (that is @eristack/primitives/money Conversion).",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/primitives#currency-pair-core"
        },
        {
          "id": "dimension-core",
          "name": "dimension-core",
          "packageName": "@eristack/primitives",
          "description": "@eristack/primitives/dimension Dimension { length, width, height, unit? } positive decimal strings: normalizeDimension (trim, positive finite, canonical toFixed, unit label trimmed, DimensionParseError code DIMENSION_PARSE_ERROR), dimensionVolume (L×W×H HALF_UP to scale default 6, padded), formatDimension \"L × W × H unit\", zod dimensionSchema. Use for SKU packaging levels, parcel/pallet dims, volumetric weight, bin fit; unit conversion via @eristack/primitives/uom in the app. Drizzle numeric columns.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/primitives#dimension-core"
        },
        {
          "id": "email-address-core",
          "name": "email-address-core",
          "packageName": "@eristack/primitives",
          "description": "@eristack/primitives/email-address normalizeEmail, parseEmailAddress, emailEquals, emailAddressSchema — lower-case local@domain normalization at the API boundary so uniqueness and contact lookups are plain string compares. Not SMTP (@eristack/messaging/comms) or templates (@eristack/messaging/email-template).",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/primitives#email-address-core"
        },
        {
          "id": "entity-id-core",
          "name": "entity-id-core",
          "packageName": "@eristack/primitives",
          "description": "@eristack/primitives/entity-id UUID v7 generate/parse/compare, entityIdToDate, Drizzle entityIdColumn, zod entityIdSchema — sortable PKs for new ERP tables. Wave 13 E1; no sibling deps.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/primitives#entity-id-core"
        },
        {
          "id": "fiscal-calendar-core",
          "name": "fiscal-calendar-core",
          "packageName": "@eristack/primitives",
          "description": "@eristack/primitives/fiscal-calendar fiscal years and open/closed periods on @eristack/primitives/timestamp wall dates — findPeriodForDate, assertPeriodOpen, listPeriods. Pair with doc-transitions lockGraph for period close.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/primitives#fiscal-calendar-core"
        },
        {
          "id": "fraction-core",
          "name": "fraction-core",
          "packageName": "@eristack/primitives",
          "description": "@eristack/primitives/fraction exact rationals as reduced num/den strings — parse n/d and mixed numbers, exact arithmetic, approximateFraction for irrationals/decimals with max denominator. Not float math.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/primitives#fraction-core"
        },
        {
          "id": "geo-core",
          "name": "geo-core",
          "packageName": "@eristack/primitives",
          "description": "@eristack/primitives/geo GeoPoint { latitude, longitude } decimal strings: normalizeGeoPoint (trim, range check lat ±90 / lng ±180, canonical toFixed, GeoParseError code GEO_PARSE_ERROR), geoDistanceKm (haversine, R=6371, HALF_UP to scale default 3, zero-padded), formatGeoPoint \"lat, lng\", zod geoPointSchema. Use for depot/site coordinates and radius checks; geocoding, routing, and PostGIS stay in the app. Drizzle numeric(10,7) not double.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/primitives#geo-core"
        },
        {
          "id": "money-adapters",
          "name": "money-adapters",
          "packageName": "@eristack/primitives",
          "description": "Persist and wire @eristack/primitives/money: Drizzle SQL columns, REST wire codec, Zod 4 schemas, Express/Nest HTTP, client revive, React form helpers including createAmountOnlyFieldValidators for flat amount strings + shared row currency (QUPS lines). Use when storing prices in SQL, validating API bodies, or mapping flat DB columns vs MoneyJSON.",
          "type": "adapter",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/primitives#money-adapters"
        },
        {
          "id": "money-amounts",
          "name": "money-amounts",
          "packageName": "@eristack/primitives",
          "description": "Construct Money with strings or minor units, run same-currency arithmetic, totals (Money.sum/min/max/average), percentages (percentOf/plusPercent/minusPercent), ratios, Discount/Markup/Tax/Percent operators, and compare amounts in @eristack/primitives/money. Use when creating prices, taxes, discounts, totals, or when an agent reaches for JS number literals for money.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/primitives#money-amounts"
        },
        {
          "id": "money-ledger",
          "name": "money-ledger",
          "packageName": "@eristack/primitives",
          "description": "Round at ledger boundaries, allocate without losing cents, convert with app-supplied FX rates, and serialize Money as JSON decimal strings in @eristack/primitives/money. Use for invoices, payment splits, multi-currency reporting, Rounding.currencyDefault, allocate, Conversion.of, moneyToJSON.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/primitives#money-ledger"
        },
        {
          "id": "payment-instrument-core",
          "name": "payment-instrument-core",
          "packageName": "@eristack/primitives",
          "description": "@eristack/primitives/payment-instrument token-safe card/debit display + gateway refs. CardPan is transient; toPersistable for Drizzle. Use before payment-manager or when modeling saved payment methods — never store PAN/CVV in SQL.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/primitives#payment-instrument-core"
        },
        {
          "id": "percent-core",
          "name": "percent-core",
          "packageName": "@eristack/primitives",
          "description": "@eristack/primitives/percent ratio strings, basis points, percentOf/plus/minus for tax and discounts without float literals. Use before @eristack/primitives/money rounding at boundaries.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/primitives#percent-core"
        },
        {
          "id": "person-core",
          "name": "person-core",
          "packageName": "@eristack/primitives",
          "description": "@eristack/primitives/person Person { name { given, family, middle?, prefix?, suffix? }, gender?, genderOther? }: normalizePerson / normalizePersonName (trim, required given+family, genderOther iff gender \"other\", PersonParseError code PERSON_PARSE), GENDER_IDENTITIES [unknown, woman, man, non_binary, prefer_not_to_say, other], normalizeGenderIdentity (\"Non-Binary\" → non_binary), formatPersonDisplay \"Prefix Given Middle Family Suffix\", formatPersonSortable \"Family Suffix, Given Middle\", zod personSchema. Use for contact/employee rows with structured Drizzle columns; compose with phone/email/contact in the handler — no sibling imports. Not org names or HRIS.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/primitives#person-core"
        },
        {
          "id": "phone-core",
          "name": "phone-core",
          "packageName": "@eristack/primitives",
          "description": "@eristack/primitives/phone normalizeE164, isValidE164, e164PhoneSchema, branded E164Phone — strict \"+CC…\" normalization at the API boundary for contacts and @eristack/messaging/comms SMS/WhatsApp. No country inference or libphonenumber; national-number forms add the dial code in the app/UI.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/primitives#phone-core"
        },
        {
          "id": "timestamp-adapters",
          "name": "timestamp-adapters",
          "packageName": "@eristack/primitives",
          "description": "@eristack/primitives/timestamp adapters (mirror money): Drizzle SQL columns, REST wire codec, Zod 4, Express/Nest HTTP, client revive, React form helpers. Use when persisting instants or wall times in SQL or validating API bodies.",
          "type": "adapter",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/primitives#timestamp-adapters"
        },
        {
          "id": "timestamp-core",
          "name": "timestamp-core",
          "packageName": "@eristack/primitives",
          "description": "Business timestamps with @eristack/primitives/timestamp: instant mode (UTC facts + IANA zone for local dates) and wall mode (local intent, DST-safe schedules). Use for transaction_date, posted_at, due_at, appointments — not raw Date timezone math.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/primitives#timestamp-core"
        },
        {
          "id": "uom-core",
          "name": "uom-core",
          "packageName": "@eristack/primitives",
          "description": "@eristack/primitives/uom fixed-ratio unit conversion with string decimal amounts — kg/g/L/pcs and custom units. Use for inventory qty before qups or stock-movement, not float math.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/primitives#uom-core"
        }
      ]
    },
    {
      "name": "@eristack/prisma",
      "version": "0.1.0",
      "description": "App-owned Prisma boot (openPrisma), schema fragment composer, and shared helpers for the Prisma adapters of @eristack packages",
      "slug": "prisma",
      "adapters": [
        "schema"
      ],
      "skills": [
        {
          "id": "prisma-core",
          "name": "prisma-core",
          "packageName": "@eristack/prisma",
          "description": "@eristack/prisma app-owned boot: openPrisma({ PrismaClient }) → { prisma, dialect, location, close } with lazy driver adapters, APP_DB_DIALECT / DATABASE_URL resolution, redacted Postgres URLs. @eristack/prisma/schema: composePrismaSchema, eristack-prisma schema sync, prisma.config helpers. Adapters never import app clients — structural PrismaClientLike only.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/prisma#prisma-core"
        }
      ]
    },
    {
      "name": "@eristack/qa",
      "version": "0.1.0",
      "description": "Playwright QA preset: every test fails on console errors and 5xx, a crawl with page skeletons, and QA skills for agents",
      "slug": "qa",
      "adapters": [
        "playwright"
      ],
      "skills": [
        {
          "id": "qa-how-to-test",
          "name": "qa-how-to-test",
          "packageName": "@eristack/qa",
          "description": "From a diff, write the developer-to-QA handoff for an @eristack/qa app: what changed, where to look, risky areas, affected journeys by id, risk tier T0 / T1 / T2. T2 runs npx playwright mcp against QA_BASE_URL. Findings are advice; a reproducible finding becomes a spec. CI pass/fail stays deterministic Playwright.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/qa#qa-how-to-test"
        },
        {
          "id": "qa-setup",
          "name": "qa-setup",
          "packageName": "@eristack/qa",
          "description": "Wire @eristack/qa into a web app: Node 22, Playwright >= 1.66, defineQaConfig, loginSetup, crawl, env QA_BASE_URL / QA_USER / QA_PASSWORD, qa/.auth gitignore, GitHub Actions qa.yml, then crawl green, allow remaining guard noise with a reason, turn on skeleton and commit baselines. Done when crawl passes on staging with skeletons.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/qa#qa-setup"
        },
        {
          "id": "qa-tests",
          "name": "qa-tests",
          "packageName": "@eristack/qa",
          "description": "Write and repair @eristack/qa Playwright specs: journeys.md, planner and generator agents, healer may change locators and waits only, role/label selectors, uniqueName, no waitForTimeout, lock shared state, tag journey ids, every escaped bug gets a spec. Import test from @eristack/qa/playwright so the guard runs.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/qa#qa-tests"
        }
      ]
    },
    {
      "name": "@eristack/runtime",
      "version": "0.1.3",
      "description": "Runtime group: REST routing, logging, health, idempotency, outbox, rate-limit, epoch, data-grid — HTTP and service infrastructure subpaths",
      "slug": "runtime",
      "adapters": [
        "data-grid",
        "data-grid/client",
        "data-grid/drizzle",
        "data-grid/express",
        "data-grid/nest",
        "data-grid/prisma",
        "data-grid/react",
        "data-grid/react-table",
        "data-grid/rest",
        "data-grid/testing",
        "data-grid/zod",
        "epoch",
        "epoch/client",
        "epoch/drizzle",
        "epoch/express",
        "epoch/logger",
        "epoch/nest",
        "epoch/prisma",
        "epoch/prisma/schema.postgresql.prisma",
        "epoch/prisma/schema.sqlite.prisma",
        "epoch/react",
        "epoch/rest",
        "epoch/testing",
        "epoch/zod",
        "health",
        "health/express",
        "health/nest",
        "idempotency",
        "idempotency/client",
        "idempotency/drizzle",
        "idempotency/express",
        "idempotency/nest",
        "idempotency/prisma",
        "idempotency/prisma/schema.postgresql.prisma",
        "idempotency/prisma/schema.sqlite.prisma",
        "idempotency/testing",
        "idempotency/zod",
        "logger",
        "logger/express",
        "logger/nest",
        "outbox",
        "outbox/drizzle",
        "outbox/prisma",
        "outbox/prisma/schema.postgresql.prisma",
        "outbox/prisma/schema.sqlite.prisma",
        "rate-limit",
        "rest",
        "rest/express",
        "rest/nest",
        "store",
        "store/adapters",
        "store/atomic",
        "store/client",
        "store/drizzle",
        "store/express",
        "store/nest",
        "store/prisma",
        "store/prisma/schema.postgresql.prisma",
        "store/prisma/schema.sqlite.prisma",
        "tenancy",
        "tenancy/drizzle",
        "tenancy/express",
        "tenancy/nest",
        "tenancy/testing",
        "tenancy/vercel",
        "tenancy/zod",
        "vercel-adapters"
      ],
      "skills": [
        {
          "id": "data-grid-adapters",
          "name": "data-grid-adapters",
          "packageName": "@eristack/runtime",
          "description": "@eristack/runtime/data-grid adapters: drizzle executeDrizzleList + columnsFromSource, prisma executePrismaList + columnsFromPrismaFields (app-owned models; decimal CAST raw path), buildDrizzleQuery, rest createDataGridListAction + {items,pageInfo,query}, express middleware, nest DataGridModule + ParseDataGridPipe, client createDataGridClient, react useDataGridController (draft/commit filter rows) + useDataGridList, validateRegisterRouteSearch (empty URL stays empty) + useRegisterDataGridSync / useLocalRegisterDataGridSync / useSyncGridQueryToUrl / useRouteSearchGridBoot with router adapter { search, navigate }, react-table useDataGridTable (@tanstack/react-table v9 manual server table). Use when wiring list HTTP/SQL/UI shells.",
          "type": "adapter",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/runtime#data-grid-adapters"
        },
        {
          "id": "data-grid-core",
          "name": "data-grid-core",
          "packageName": "@eristack/runtime",
          "description": "Pure @eristack/runtime/data-grid: createDataGrid, parse/serialize JSON search params (TanStack Router–aligned filters/sorts; register lists keep an empty URL empty via `validateRegisterRouteSearch` on `/react`), decimal/money field types for string amount sort/filter without Number(), toSearch/fromSearch, advanced vs search modes, filter ops, multi-sort, offset/cursor pagination, applyInMemory. Use for dynamic list queries without HTTP or Drizzle.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/runtime#data-grid-core"
        },
        {
          "id": "epoch-adapters",
          "name": "epoch-adapters",
          "packageName": "@eristack/runtime",
          "description": "Wire @eristack/runtime/epoch: Drizzle createEpochTables/createDrizzleEpochStore, Prisma createPrismaEpochStore (sync schema.sqlite.prisma or schema.postgresql.prisma with --provider), Express createEpochRouter, Nest EpochModule, createEpochClient, useEpochCachePolicy and useEpochInvalidation React hooks, registerEpochBackseat for prototypes.",
          "type": "adapters",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/runtime#epoch-adapters"
        },
        {
          "id": "epoch-core",
          "name": "epoch-core",
          "packageName": "@eristack/runtime",
          "description": "@eristack/runtime/epoch headless data-version counters: current/bump per scope, compareEpochs use-cache vs refetch, resolveCachePolicy, StaleEpochError. Drizzle default; memory store tests only.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/runtime#epoch-core"
        },
        {
          "id": "health-core",
          "name": "health-core",
          "packageName": "@eristack/runtime",
          "description": "@eristack/runtime/health createHealthRegistry + registerCheck(name, fn) → runLiveness / runReadiness with per-check durationMs; aggregateStatus maps ok→200, degraded→503. Express createHealthRouter {liveness, readiness}; Nest HealthModule.forRoot + HEALTH_REGISTRY. Use for /health and /ready probes (Postgres, outbox lag, S3). Checks must be wrapped so they never throw or hang; they run sequentially.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/runtime#health-core"
        },
        {
          "id": "idempotency-adapters",
          "name": "idempotency-adapters",
          "packageName": "@eristack/runtime",
          "description": "@eristack/runtime/idempotency adapters: drizzle createIdempotencyTables + createDrizzleIdempotencyStore, prisma createPrismaIdempotencyStore (+ schema fragment), express wrapIdempotentHandler({ guard, scopeFromReq }, handler) → replay 200 / 409 JSON, nest IdempotencyInterceptor + mapIdempotencyError, client createIdempotencyClientFetch (one key per submit intent), zod schemas. Use when wiring the guard into HTTP and the browser; no header means the handler runs unguarded.",
          "type": "adapter",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/runtime#idempotency-adapters"
        },
        {
          "id": "idempotency-core",
          "name": "idempotency-core",
          "packageName": "@eristack/runtime",
          "description": "@eristack/runtime/idempotency createIdempotencyGuard({ store, defaultLeaseMs, waitOnPending }) → run(key, fn) / runScoped({ scope: { tenantId, scope }, key, requestHash, fn }): atomic claim with lease, run once, replay stored result, 409 IDEMPOTENCY_REQUEST_MISMATCH on different body, IDEMPOTENCY_CONFLICT while pending. Pair with domain UNIQUE(tenant_id, idempotency_key). Drizzle store is production; memory store tests only. Architecture: #idempotency-and-outbox.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/runtime#idempotency-core"
        },
        {
          "id": "logger-core",
          "name": "logger-core",
          "packageName": "@eristack/runtime",
          "description": "@eristack/runtime/logger JSON-lines logger: createLogger({ name, level default info, context, sink }) → debug/info/warn(msg, data), error(msg, err, data), child(context); record { level, message, timestamp, name, context, data, error{name,message,stack} }. Express createLoggerMiddleware ({ logger, requestIdHeader x-request-id, resolveContext }) + getRequestLogger(req) logs request.start/finish with status+durationMs; Nest LoggerModule.forRoot + LoggingInterceptor (APP_INTERCEPTOR) adds request.error. Sink defaults console.log or __ERISTACK_LOGGER_SINK__. Server-only; no redaction/transport.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/runtime#logger-core"
        },
        {
          "id": "outbox-core",
          "name": "outbox-core",
          "packageName": "@eristack/runtime",
          "description": "@eristack/runtime/outbox transactional outbox: createOutbox(store).enqueue({ id, aggregateType, aggregateId, messageType, payloadJson, idempotencyKey }) inside the domain TX (build the Drizzle store on the tx handle), processBatch(limit, handlers) in a worker → comms/payment/PDF with outbox:${id} keys. Duplicate key returns existing row; failed is terminal until your SQL sweep; one worker per table. Drizzle or Prisma store production, memory store tests only.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/runtime#outbox-core"
        },
        {
          "id": "rate-limit-core",
          "name": "rate-limit-core",
          "packageName": "@eristack/runtime",
          "description": "@eristack/runtime/rate-limit createRateLimiter({ windowMs, max }).check(key, nowMs?) → { allowed, limit, remaining, resetAt } — fixed-window, in-process limiter for single-instance APIs, dev, and tests; first guard on partner routes before @eristack/access/api-key. Per-process counters: implement the same RateLimiter contract over Redis for multi-instance production.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/runtime#rate-limit-core"
        },
        {
          "id": "rest-core",
          "name": "rest-core",
          "packageName": "@eristack/runtime",
          "description": "@eristack/runtime/rest declarative route table: defineRoutes([{ method, path \"/orders/:id\", handler(ctx { params, query, body, headers }) → { status, body?, headers? }, summary, tags }]) → router.dispatch() for tests; mountExpressRest / createExpressRestMiddleware (Express 5, unmatched → next) / createExpressRestRouter (Express 4); RestModule.forRoutes (Nest catch-all, 404 JSON); toOpenApiDocument + mergeOpenApiDocuments (3.1 paths only). First-match, :param only, no middleware — auth/logging/idempotency mount before it. Prefer @eristack/business/opinion for ERP docs.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/runtime#rest-core"
        },
        {
          "id": "tenancy-adapters",
          "name": "tenancy-adapters",
          "packageName": "@eristack/runtime",
          "description": "@eristack/runtime/tenancy adapters: drizzle pgSchemaPerTenant, sqliteFilePerTenant, sqliteMemoryPerTenant, ensureTenancyRegistry, createDrizzleTenantStore, assertMigrationsAreTenantSafe; express tenancyMiddleware, tenantCtx, tenantErrorHandler; nest TenancyModule, TenancyInterceptor, Tenant, TenantCtx, TenantExceptionFilter; vercel createTenantGateway; testing createTestTenancy; zod tenantKeySchema, tenantRecordSchema, provisionTenantInputSchema. Wire schema-per-tenant Postgres, HTTP, the Vercel gateway, tests, and request validation.",
          "type": "adapter",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/runtime#tenancy-adapters"
        },
        {
          "id": "tenancy-core",
          "name": "tenancy-core",
          "packageName": "@eristack/runtime",
          "description": "@eristack/runtime/tenancy schema-per-tenant isolation: parseTenantKey, DEFAULT_RESERVED_TENANT_LABELS, createTenantRuntime (get/provision/reset/remove/migrateAll/evict/closeAll), createTenantResolver, fromHost, fromHeader, fromSignedHeader, signTenantHeaders, runWithTenant, currentTenant, requireTenant, createMemoryTenantStore, mapTenantError. Use when separating data per client, workspace, or subdomain. Postgres schema per tenant — not row-level tenant_id. Queries stay unqualified.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/runtime#tenancy-core"
        },
        {
          "id": "vercel-adapters-core",
          "name": "vercel-adapters-core",
          "packageName": "@eristack/runtime",
          "description": "@eristack/runtime/vercel-adapters createVercelExpressHandler(app) as the single Vercel Node function default export + defaultVercelDeployNotes (60s maxDuration, ~4.5MB body, singleton/lazy-pool cold-start rules). Use when deploying an Express + Drizzle Eristack API to Vercel: one rewrite to the function, module-scope app and pool, outbox via cron route, uploads via presigned S3. No Vercel SDK.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/runtime#vercel-adapters-core"
        }
      ]
    },
    {
      "name": "@eristack/schema",
      "version": "0.1.1",
      "description": "Define tables once, generate typed Drizzle tables and Prisma models (Postgres, SQLite, MySQL) with parity checks — dependency-free core, db subpaths",
      "slug": "schema",
      "adapters": [
        "db",
        "db/drizzle",
        "db/parity",
        "db/prisma"
      ],
      "skills": [
        {
          "id": "schema-cli",
          "name": "schema-cli",
          "packageName": "@eristack/schema",
          "description": "eristack-schema CLI and config: defineSchemaConfig, generate/check workspace drift, describe definitions, Postgres parity — programmatic API on @eristack/schema/db.",
          "type": "guide",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/schema#schema-cli"
        },
        {
          "id": "schema-core",
          "name": "schema-core",
          "packageName": "@eristack/schema",
          "description": "@eristack/schema — define tables once (fields, keys, indexes) and generate typed Drizzle tables and Prisma models for Postgres, SQLite and MySQL, with a Postgres parity check.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/schema#schema-core"
        },
        {
          "id": "schema-db-prisma",
          "name": "schema-db-prisma",
          "packageName": "@eristack/schema",
          "description": "@eristack/schema/db/prisma — generatePrismaFragment from TableIR/TableSetIR to provider-aware Prisma model fragments (postgresql/sqlite), golden fixtures, prisma validate, Postgres DDL parity.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/schema#schema-db-prisma"
        }
      ]
    },
    {
      "name": "@eristack/ui",
      "version": "0.1.2",
      "description": "ERP UI stack group — design tokens, form controls, list and document shells, grids, multitab, and keyboard spreadsheet operator",
      "slug": "ui",
      "adapters": [
        "command-palette",
        "command-palette/hotkeys",
        "design-system",
        "design-system/react",
        "design-system/tokens.css",
        "doc-shell",
        "feedback",
        "feedback/react",
        "filter-builder",
        "form-ui",
        "form-ui/pacer",
        "line-grid",
        "list-shell",
        "master-detail",
        "multitab",
        "multitab/react",
        "multitab/react/tanstack",
        "policy-ui",
        "spreadsheet-operator",
        "spreadsheet-operator/react",
        "spreadsheet-operator/react/virtual"
      ],
      "skills": [
        {
          "id": "command-palette-core",
          "name": "command-palette-core",
          "packageName": "@eristack/ui",
          "description": "@eristack/ui/command-palette useCommandPalette(initialOpen?) → { open, setOpen, openPalette, closePalette, togglePalette } + CommandPaletteDialog { open, onClose, title, children } (aria-modal shell, backdrop click closes, null when closed, erista-command-palette* hooks). Use for Cmd/Ctrl+K navigation in ERP apps; app supplies commands (Router routes, rbac-filtered), search, arrow keys, Escape, and CSS. No fuzzy search, registry, or focus trap.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ui#command-palette-core"
        },
        {
          "id": "design-system-core",
          "name": "design-system-core",
          "packageName": "@eristack/ui",
          "description": "@eristack/ui/design-system Erista tokens (12 --erista-* CSS vars: HSL colour triplets, radius, density gaps) via tokens.css subpath or ERISTACK_CSS_VARS/eristaCssVarMap, Tailwind v3 tailwindPreset (background/foreground/primary/muted/border/destructive, rounded, density spacing), and React DensityProvider/useDensity()/densityClassNames. Load first for any @eristack/ui-* app; shadcn components stay in the app. No typography/shadow tokens; useDensity has no setter.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ui#design-system-core"
        },
        {
          "id": "doc-shell-core",
          "name": "doc-shell-core",
          "packageName": "@eristack/ui",
          "description": "@eristack/ui/doc-shell presentational document page chrome: DocShell { header, actions, children }, DocHeader { title, subtitle, badges }, DocDetailHeading { number, status, context, primary, print, more }, DocActionBar { leading, trailing } with stable erista-doc-* CSS hooks and data-component attributes. Use for invoice/PO/job detail routes (with line-grid, policy-ui gates, multitab tabs). No state, no styles shipped, no pbac logic — app owns those.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ui#doc-shell-core"
        },
        {
          "id": "feedback-core",
          "name": "feedback-core",
          "packageName": "@eristack/ui",
          "description": "@eristack/ui/feedback createBusy().run(work, label) nested counter; runFeedbackSequence confirm→busy→callbacks; createProgressObserver for fetch/mutate/navigate signals. React BusyProvider/useBusyState. App owns lock UI and toasts. Pair with @eristack/runtime/store/express createErrorCatalog for B2 disposition. Use for ERP shell busy lock (3ss B1/B5).",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ui#feedback-core"
        },
        {
          "id": "filter-builder-core",
          "name": "filter-builder-core",
          "packageName": "@eristack/ui",
          "description": "@eristack/ui/filter-builder v0 chrome for data-grid list filters: FilterChipBar { children } and FilterSheet { open, title, children, footer } (role=dialog, null when closed) with erista-filter-* CSS hooks. Bind to @eristack/runtime/data-grid controller draft (filterRows, fields, opsForField, add/update/removeFilterRow, commitFilters, isDirty) and form-ui editors; string values only. No state, no pickers, no focus trap.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ui#filter-builder-core"
        },
        {
          "id": "form-ui-core",
          "name": "form-ui-core",
          "packageName": "@eristack/ui",
          "description": "@eristack/ui/form-ui string-first native inputs: MoneyInput { amount, currency, onAmountChange, onParsed, round } (blur → submitAmountOnlyFormValue: HALF_EVEN to currency scale, \"12.345\"→\"12.34\", no padding, round:false keeps scale, invalid throws ParseError), PercentInput { value, onValueChange }, TimestampWallInput { value YYYY-MM-DD, onValueChange }, SearchableSelect { value, options, onValueChange, loading }, FormField { label, hint, error }. Use for document header fields, master pickers, line-grid cells, filter editors with TanStack Form; values equal API strings (MoneyJSON/decimal/wall). No number inputs, no styles.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ui#form-ui-core"
        },
        {
          "id": "line-grid-core",
          "name": "line-grid-core",
          "packageName": "@eristack/ui",
          "description": "@eristack/ui/line-grid useLineGridRecalc(CalculateLineInput) → { line: CalculatedLine, applyPatch (PatchLineInput → qups patchLine), recalculate } and LineGrid { line, columns {id, header}, renderCell(id, line) } single-row table with erista-line-grid hook. Use for invoice/PO/job line editors with form-ui cells; truth modes quantity+unitPrice | quantity+subtotal | unitPrice+subtotal; fields subtotal/net/total (no lineTotal). Same calculateLine on server insert. N lines = N grids or own table; keyboard via spreadsheet-operator; many rows → spreadsheet-operator/react/virtual.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ui#line-grid-core"
        },
        {
          "id": "list-shell-core",
          "name": "list-shell-core",
          "packageName": "@eristack/ui",
          "description": "@eristack/ui/list-shell presentational list page frame: ListPageLayout { toolbar, banner, children }, ListToolbar { leading, children, trailing }, QueryStateBanner { isLoading, isError, isEmpty, messages } (loading→error→empty precedence, role=status/alert) with erista-list-* CSS hooks. Use with @eristack/runtime/data-grid/react useDataGridList ({ schema, client }) → items/pageInfo/controller and filter-builder chips. No fetching, no table, no filter logic.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ui#list-shell-core"
        },
        {
          "id": "master-detail-core",
          "name": "master-detail-core",
          "packageName": "@eristack/ui",
          "description": "@eristack/ui/master-detail MasterDetailLayout { master, detail } — aside + section split with erista-master-detail__master/__detail CSS hooks for picker and list-then-edit workspaces. Master is usually @eristack/ui/list-shell + data-grid; selection lives in Router search (?selected=), detail in TanStack Query. pickerMasters(rows, currentId) for deactivated master pickers. No selection state, no responsive logic, no className prop in v0.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ui#master-detail-core"
        },
        {
          "id": "multitab-core",
          "name": "multitab-core",
          "packageName": "@eristack/ui",
          "description": "@eristack/ui/multitab: headless multi-tab workspace for React ERP screens — pathname tab ids, searchByTabId (TanStack validateSearch restore on tab switch), closeGuard, MultitabRouterProvider URL sync. UI chrome stays in the app.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ui#multitab-core"
        },
        {
          "id": "policy-ui-core",
          "name": "policy-ui-core",
          "packageName": "@eristack/ui",
          "description": "@eristack/ui/policy-ui Can { permission, allowed, fallback } and BusinessPolicyGate { policyId, allowed, fallback } — React gates that render children or fallback from a boolean. Use for action buttons on document pages/list toolbars; allowed comes from rbac useCan, pbac useBusinessPolicy, or server allowedActions. v0: allowed defaults true, ids are labels only, hidden is not enforcement.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ui#policy-ui-core"
        },
        {
          "id": "spreadsheet-operator-adapters",
          "name": "spreadsheet-operator-adapters",
          "packageName": "@eristack/ui",
          "description": "@eristack/ui/spreadsheet-operator/react: SpreadsheetScopeProvider { config, onCommit({ gridId, address, fieldKey, value }), deactivateOnOutsidePointerDown } (window keydown + outside click deactivate), SpreadsheetTable { descriptor } (role grid), SpreadsheetNavCell { address } (role gridcell, data-active / data-editing / aria-selected, roving tabIndex), SpreadsheetTextCell { address, value, onCommit }, useSpreadsheetGrid + SpreadsheetGridIdProvider for div grids, useSpreadsheetCellEditor({ address, readValue, writeValue, onCommit, onCancel }) to bridge form-ui MoneyInput or a Select. Style via data-spreadsheet-active / data-active; no CSS ships. Use when wiring keyboard grids in React ERP screens.",
          "type": "adapter",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ui#spreadsheet-operator-adapters"
        },
        {
          "id": "spreadsheet-operator-core",
          "name": "spreadsheet-operator-core",
          "packageName": "@eristack/ui",
          "description": "@eristack/ui/spreadsheet-operator headless Excel-like keyboard machine: createSpreadsheetOperator(config) with registerGrid({ id, rowCount, colCount, cellAt → { kind editable|select|display|readonly, fieldKey } }), dispatch/handleKeyDown, state inactive → active → editing, effects startEdit/commit { fieldKey }/cancel, getNextEditableAddress. Defaults: Tab wraps, arrows stop at edges, Enter edits then commits and moves down, type-to-edit, arrows in edit move the caret. Also createVersionedQueue (serial PATCH expectedVersion) and buildGridDescriptor(columns) + navKindFromCellKind. Use for in-browser grids with one active grid per scope; commit → qups patchLine in the app. Not xlsx export (spreadsheet-render) and not HTTP lists (data-grid).",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/ui#spreadsheet-operator-core"
        }
      ]
    },
    {
      "name": "@eristack/unlocode",
      "version": "0.1.0",
      "description": "UN/LOCODE port and place codes — normalize five-character locodes with ISO 3166 country validation",
      "slug": "unlocode",
      "adapters": [
        "zod"
      ],
      "skills": [
        {
          "id": "unlocode-core",
          "name": "unlocode-core",
          "packageName": "@eristack/unlocode",
          "description": "@eristack/unlocode UN/LOCODE normalization for ports and trade locations. Depends on @eristack/iso-3166 for country prefix. Use for B/L, forwarding, and logistics locode fields — not for tenant port masters or full UN datasets.",
          "type": "core",
          "loadCommand": "pnpm dlx @tanstack/intent@latest load @eristack/unlocode#unlocode-core"
        }
      ]
    }
  ]
} as KnowledgeCatalog;
