export { packageDocsGithubHref, siteConfig } from "@/lib/site-config";

/** Display / filesystem order: primitive → registries → capability → service → infrastructure → ui → features → ai */
export const packageCategories = [
  {
    id: "primitive",
    label: "Primitive",
    href: "/primitive",
    tagline: "Domain value types you can trust in a ledger.",
    description:
      "Core domain value types — money, timestamps, units, percents, fiscal periods, addresses, and other pure calculation building blocks. Core is framework-free; optional adapters for SQL, HTTP, and forms.",
    highlights: [
      {
        title: "Correct by construction",
        body: "Currency, scale, and arithmetic rules live in the type — not in scattered helpers.",
      },
      {
        title: "Framework free",
        body: "Use the same primitive from a Nest service, a React form, or a batch job.",
      },
      {
        title: "Business time",
        body: "Instant (UTC facts) and wall (local schedules) with IANA zones — DST gaps handled explicitly.",
      },
    ],
  },
  {
    id: "registries",
    label: "Registries",
    href: "/registries",
    tagline: "Authoritative code lists — ISO, UN/LOCODE, and friends.",
    description:
      "Registry packages validate and normalize standard codes (countries, ports, languages). Bulk datasets and seeds live in reference-data (capability); your enabled ports and regions stay in app tables.",
    highlights: [
      {
        title: "One package per code system",
        body: "iso-3166, unlocode, id-wilayah, iso-4217 — one package per code system.",
      },
      {
        title: "Not your CRM masters",
        body: "Libraries parse codes; apps own which rows are active per company.",
      },
      {
        title: "Pairs with reference-data",
        body: "Versioned seed packs when you need the full list in Postgres.",
      },
    ],
  },
  {
    id: "capability",
    label: "Capability",
    href: "/capability",
    tagline: "Reusable business capabilities apps compose into products.",
    description:
      "Capabilities are opinionated domain features — document numbers, line pricing, status graphs, and more — with optional persistence and thin adapters when you need them.",
    highlights: [
      {
        title: "Compose into products",
        body: "Drop a capability into an ERP path without adopting a platform.",
      },
      {
        title: "Core stays pure",
        body: "Token DSLs, sequences, and format rules work without Express or Drizzle.",
      },
      {
        title: "Adapters on demand",
        body: "Wire REST/Nest/React only where a settings UI or store is required.",
      },
    ],
  },
  {
    id: "service",
    label: "Service",
    href: "/service",
    tagline: "Lifecycle services with stores and framework shells.",
    description:
      "Services own long-lived flows — auth sessions, payment intents, file uploads, list queries, cache epochs — while your app still owns users, UX, and business tables.",
    highlights: [
      {
        title: "Inject, don’t absorb",
        body: "Pass your DB, secrets, and host. The library never opens connections for you.",
      },
      {
        title: "Child resources",
        body: "Credentials, payment methods, and file refs hang off your entities — not library-owned masters.",
      },
      {
        title: "Thin shells",
        body: "Express, Nest, and React adapters stay boring so the core stays portable.",
      },
    ],
  },
  {
    id: "infrastructure",
    label: "Infrastructure",
    href: "/infrastructure",
    tagline: "Headless runtime glue for apps that deploy anywhere.",
    description:
      "Infrastructure packages wire observability, mock backends, and REST shells — without absorbing your domain or database.",
    highlights: [
      {
        title: "Deploy-aware",
        body: "Structured logging and tracing that read well on Vercel, Fly, or bare metal.",
      },
      {
        title: "Mock without lying",
        body: "Frontends get a real engine-backed fake backend — not ad-hoc fetch stubs.",
      },
      {
        title: "Thin HTTP shells",
        body: "Headless route tables mount on Express or Nest — apps own handlers and schemas.",
      },
    ],
  },
  {
    id: "ui",
    label: "UI",
    href: "/ui",
    tagline: "Composable React surfaces for dense ERP workspaces.",
    description:
      "UI libraries for patterns every operations app repeats — multi-tab workspaces, data-dense chrome, and headless shells over your TanStack stack.",
    highlights: [
      {
        title: "Headless first",
        body: "Behavior and state live in the package; your design system owns pixels.",
      },
      {
        title: "TanStack-native",
        body: "Query, Router, and Form assumptions baked in — not fighting your stack.",
      },
      {
        title: "ERP-shaped",
        body: "Built for document-heavy, multi-entity screens — not marketing sites.",
      },
    ],
  },
  {
    id: "features",
    label: "Features",
    href: "/features",
    tagline: "Vertical modules — reserved. Long construction ahead.",
    description:
      "Layer 06 holds future @eristack/feature-* packages: cohesive document families on top of the spine. Logger, REST, Backseat, and multitab are alpha — apps compose qups, pbac, doc-number, and friends today; this floor is scaffolding only.",
    highlights: [
      {
        title: "Spine first",
        body: "Primitives through UI must be production-trusted before any vertical npm package.",
      },
      {
        title: "Under construction",
        body: "No feature alpha on the roadmap calendar — gates, not dates.",
      },
      {
        title: "Compose today",
        body: "document-lines-erp and compose-spine recipes — apps own vertical tables until then.",
      },
    ],
  },
  {
    id: "ai",
    label: "AI",
    href: "/ai",
    tagline: "Agent knowledge, local workflow, and maintainer tickets.",
    description:
      "AI packages help agents recommend the right Eristack libraries, keep project memory local, and generate portable tickets for maintainers — without replacing Intent, git, or your editor.",
    highlights: [
      {
        title: "Recommend first",
        body: "Route product asks to @eristack packages before inventing another money lib.",
      },
      {
        title: "Local-first memory",
        body: "FTS + on-device vectors and sprint folders stay on disk.",
      },
      {
        title: "Tickets that travel",
        body: "Bug and suggestion files consumers can send for an agent fixer-upper.",
      },
    ],
  },
] as const;

export type PackageCategoryId = (typeof packageCategories)[number]["id"];

export const packageStatuses = ["alpha", "beta", "stable", "coming-soon"] as const;
export type PackageStatus = (typeof packageStatuses)[number];

export const packages = [
  {
    slug: "primitives",
    name: "@eristack/primitives",
    title: "Primitives",
    category: "primitive" as const,
    directory: "packages/groups/primitives",
    href: "/primitives",
    docsHref: "/docs/primitives",
    tagline: "Money, time, measures, party fields, and calendars — one install, subpath imports.",
    description:
      "Group package for 18 pure TypeScript primitives: @eristack/primitives/money (Drizzle, REST, Zod, Express, Nest, client, React, react/fields), timestamp, percent, fraction, uom, dimension, geo, address, phone, email-address, person, contact, checksum, entity-id, currency-pair, business-calendar, fiscal-calendar, payment-instrument. No root export.",
    status: "alpha" as const,
    install: "pnpm add @eristack/primitives",
    highlights: [
      {
        title: "String-first money",
        body: "Money, percent, and fraction stay decimal-string safe — the spine every ERP group imports.",
      },
      {
        title: "Adapter subpaths",
        body: "money/timestamp keep drizzle, rest, zod, express, nest, client, react, and react/fields entrypoints.",
      },
      {
        title: "Compose party fields",
        body: "Phone, email, person, contact, and address normalize at your handler — no sibling imports in core.",
      },
    ],
    sample: {
      filename: "money.ts",
      language: "ts",
      code: `import { Money } from "@eristack/primitives/money"

const total = Money.of("19.99", "USD")
  .add(Money.of("0.10", "USD"))`,
    },
  },
  {
    slug: "iso-3166",
    name: "@eristack/iso-3166",
    title: "ISO 3166",
    category: "registries" as const,
    directory: "packages/registries/iso-3166",
    href: "/iso-3166",
    docsHref: "/docs/iso-3166",
    tagline: "Assigned ISO country codes — alpha-2, alpha-3, subdivisions.",
    description:
      "Registries layer — validate assigned ISO 3166-1 alpha-2, convert alpha-3, normalize ISO 3166-2 subdivision ids. Pair with @eristack/primitives/address for postal shape; reference-data for full dataset seeds.",
    status: "alpha" as const,
    install: "pnpm add @eristack/iso-3166",
    highlights: [
      {
        title: "Assigned codes",
        body: "Reject QQ-style two-letter strings — not just regex format checks.",
      },
      {
        title: "Alpha-3 feeds",
        body: "IDN → ID for customs, banking, and legacy integrations.",
      },
      {
        title: "Subdivision prefix",
        body: "US-CA / ID-JK normalized with country match before SQL.",
      },
    ],
    sample: {
      filename: "country.ts",
      language: "ts",
      code: `import { normalizeAlpha2, alpha3ToAlpha2 } from "@eristack/iso-3166"

normalizeAlpha2("id") // "ID"
alpha3ToAlpha2("IDN") // "ID"`,
    },
  },
  {
    slug: "unlocode",
    name: "@eristack/unlocode",
    title: "UN/LOCODE",
    category: "registries" as const,
    directory: "packages/registries/unlocode",
    href: "/unlocode",
    docsHref: "/docs/unlocode",
    tagline: "Ports and trade locations — five-character UN/LOCODE.",
    description:
      "Normalize ID JKT → IDJKT, validate country prefix via iso-3166, parse pol/pod on forwarding documents. Sample major ports in-package; full UN lists via reference-data later.",
    status: "alpha" as const,
    install: "pnpm add @eristack/unlocode",
    highlights: [
      {
        title: "B/L friendly",
        body: "Compact storage, spaced display — same rules in API and forms.",
      },
      {
        title: "ISO country gate",
        body: "Invalid country prefixes fail before bad locodes hit SQL.",
      },
      {
        title: "Masters stay in app",
        body: "Library validates codes; you own enabled ports per company.",
      },
    ],
    sample: {
      filename: "port.ts",
      language: "ts",
      code: `import { normalizeUnlocode, formatUnlocodeDisplay } from "@eristack/unlocode"

const pol = normalizeUnlocode("ID JKT")
formatUnlocodeDisplay(pol) // "ID JKT"`,
    },
  },
  {
    slug: "id-wilayah",
    name: "@eristack/id-wilayah",
    title: "Indonesia admin divisions",
    category: "registries" as const,
    directory: "packages/registries/id-wilayah",
    href: "/id-wilayah",
    docsHref: "/docs/id-wilayah",
    tagline: "Official numeric admin codes — province through village.",
    description:
      "Normalize 2/4/7/10-digit ministry-style codes, bundled registry through ~84k villages, English unit kinds through hamlet and neighborhood. Pair with iso-3166 for country ID and address for postal shape.",
    status: "alpha" as const,
    install: "pnpm add @eristack/id-wilayah",
    highlights: [
      {
        title: "Hierarchy parse",
        body: "parseAdminDivisionCode — segments without hand-splitting strings.",
      },
      {
        title: "Bundled snapshot",
        body: "Node gzip loader for national registry; app owns pickers and deactivations.",
      },
      {
        title: "Sub-village kinds",
        body: "Hamlet, community block, neighborhood local ids under a village code.",
      },
    ],
    sample: {
      filename: "village.ts",
      language: "ts",
      code: `import { normalizeAdminDivisionCode, parseAdminDivisionCode } from "@eristack/id-wilayah"

const code = normalizeAdminDivisionCode("3171010001")
parseAdminDivisionCode(code).segments.district // "3171010"`,
    },
  },
  {
    slug: "business",
    name: "@eristack/business",
    title: "Business",
    category: "capability" as const,
    directory: "packages/groups/business",
    href: "/business",
    docsHref: "/docs/business",
    tagline: "QUPS, doc numbers, ledgers, valuations, and ERP routes — import by subpath only.",
    description:
      "Group package: `@eristack/business/qups`, `/tax`, `/rounding-policy`, `/doc-number`, `/doc-transitions`, `/hash-chained-ledger`, `/financial-ledger`, `/stock-movement`, `/valuations`, and `/opinion` (HTTP route table).",
    status: "alpha" as const,
    install: "pnpm add @eristack/business",
    highlights: [
      {
        title: "Line economics",
        body: "QUPS two-of-three pricing, tax schedules, and rounding policies on @eristack/primitives/money strings.",
      },
      {
        title: "Audit ledgers",
        body: "Hash-chained qty/value primitives with financial, stock, and valuation engines on Drizzle.",
      },
      {
        title: "Document spine",
        body: "Doc numbers, PBAC transition presets, and opinionated REST route tables for ERP documents.",
      },
    ],
    sample: {
      filename: "business-line.ts",
      language: "ts",
      code: `import { calculateLine } from "@eristack/business/qups"
import { createDocNumber } from "@eristack/business/doc-number"
import { createFinancialLedger } from "@eristack/business/financial-ledger"

const line = calculateLine({ truth: "quantity+unitPrice", currency: "USD", quantity: "1", unitPrice: "100" })
const number = await createDocNumber({ store, sequences }).next("invoice")`,
    },
  },
  {
    slug: "runtime",
    name: "@eristack/runtime",
    title: "Runtime",
    category: "service" as const,
    directory: "packages/groups/runtime",
    href: "/runtime",
    docsHref: "/docs/runtime",
    tagline: "REST, logging, health, idempotency, outbox, rate limits, epoch, and data-grid — import by subpath only.",
    description:
      "Group package: `@eristack/runtime/rest`, `/logger`, `/vercel-adapters`, `/health`, `/idempotency`, `/outbox`, `/rate-limit`, `/epoch`, and `/data-grid`. HTTP and service runtime subpaths; no root export.",
    status: "alpha" as const,
    install: "pnpm add @eristack/runtime",
    highlights: [
      {
        title: "Routes as data",
        body: "defineRoutes tables mount on Express/Nest; opinion and spine packages share the contract.",
      },
      {
        title: "Platform guards",
        body: "Rate limit → auth → idempotency ordering with JSON logging and health probes.",
      },
      {
        title: "List + cache",
        body: "data-grid list envelope and epoch scopes for TanStack Query invalidation.",
      },
    ],
    sample: {
      filename: "runtime-rest.ts",
      language: "ts",
      code: `import { defineRoutes } from "@eristack/runtime/rest"
import { createLoggerMiddleware } from "@eristack/runtime/logger/express"
import { createDataGrid } from "@eristack/runtime/data-grid"

export const api = defineRoutes([{ method: "GET", path: "/ok", handler: () => ({ status: 200, body: { ok: true } }) }])
const grid = createDataGrid(schema)`,
    },
  },
  {
    slug: "access",
    name: "@eristack/access",
    title: "Access",
    category: "service" as const,
    directory: "packages/groups/access",
    href: "/access",
    docsHref: "/docs/access",
    tagline: "RBAC, ABAC, PBAC, JWT, OAuth, and API keys — import by subpath only.",
    description:
      "Group package: `@eristack/access/rbac`, `/abac`, `/pbac`, `/jwt-auth`, `/oauth` (+ `/oauth/provider`), and `/api-key`. Identity and authorization subpaths; no root export.",
    status: "alpha" as const,
    install: "pnpm add @eristack/access",
    highlights: [
      {
        title: "Policy stack",
        body: "RBAC who may try · ABAC attribute ceilings · PBAC document law.",
      },
      {
        title: "JWT + OAuth",
        body: "Credentials as child of your users; OAuth consumer/provider with IdP drivers.",
      },
      {
        title: "Subpaths only",
        body: "Express/Nest/React/Drizzle adapters per member — import what you mount.",
      },
    ],
    sample: {
      filename: "access-rbac.ts",
      language: "ts",
      code: `import { createRbac } from "@eristack/access/rbac"
import { createRbacTables, createDrizzleRbacStore } from "@eristack/access/rbac/drizzle"

const tables = createRbacTables("pgsql")
const rbac = createRbac({ store: createDrizzleRbacStore({ db, tables }) })
await rbac.can(userId, "orders.create")`,
    },
  },
  {
    slug: "messaging",
    name: "@eristack/messaging",
    title: "Messaging",
    category: "service" as const,
    directory: "packages/groups/messaging",
    href: "/messaging",
    docsHref: "/docs/messaging",
    tagline: "Outbound email/SMS/WhatsApp and {{var}} templates — import by subpath only.",
    description:
      "Group package: `@eristack/messaging/comms` (SendGrid, Postmark, Mailgun, Resend, Twilio, Vonage, Meta drivers, Drizzle delivery log, Express webhooks) and `@eristack/messaging/email-template` (logic-free tenant templates).",
    status: "alpha" as const,
    install: "pnpm add @eristack/messaging",
    highlights: [
      {
        title: "Comms hub",
        body: "createCommsHub + fetch-based vendor drivers + idempotent send log in Drizzle.",
      },
      {
        title: "Email templates",
        body: "renderEmailTemplate / extractTemplateKeys — pair with comms in outbox handlers.",
      },
      {
        title: "Subpaths only",
        body: "No root export; use comms/* and email-template explicitly.",
      },
    ],
    sample: {
      filename: "messaging-send.ts",
      language: "ts",
      code: `import { createCommsHub } from "@eristack/messaging/comms"
import { createSendGridEmailDriver } from "@eristack/messaging/comms/sendgrid"
import { renderEmailTemplate } from "@eristack/messaging/email-template"

const hub = createCommsHub({
  store,
  drivers: { sendgrid: createSendGridEmailDriver({ apiKey, defaultFrom }) },
})
const html = renderEmailTemplate(tpl.html, vars, { escapeHtml: true })
await hub.send({ channel: "email", vendor: "sendgrid", idempotencyKey, to, subject, html })`,
    },
  },
  {
    slug: "files",
    name: "@eristack/files",
    title: "Files",
    category: "service" as const,
    directory: "packages/groups/files",
    href: "/files",
    docsHref: "/docs/files",
    tagline: "Uploads, PDF drivers, and spreadsheet export — import by subpath only.",
    description:
      "Group package: `@eristack/files/file-manager` (S3 presign, FileRef, Express/REST/client/React), `@eristack/files/pdf-render` (HTML→PDF driver seam), `@eristack/files/spreadsheet-render` (xlsx/csv workbook export).",
    status: "alpha" as const,
    install: "pnpm add @eristack/files",
    highlights: [
      {
        title: "File manager",
        body: "Presigned browser PUT, Drizzle metadata, inline or attachment download URLs.",
      },
      {
        title: "Render drivers",
        body: "PDF and spreadsheet stubs in core; Puppeteer/ExcelJS stay in the app.",
      },
      {
        title: "Subpaths only",
        body: "No root export; use file-manager/*, pdf-render, spreadsheet-render explicitly.",
      },
    ],
    sample: {
      filename: "files.ts",
      language: "ts",
      code: `import { createFileManager } from "@eristack/files/file-manager"
import { createS3StorageDriver } from "@eristack/files/file-manager/s3"
import { createFileManagerRouter } from "@eristack/files/file-manager/express"

const fileManager = createFileManager({
  driver: createS3StorageDriver({ bucket: process.env.S3_BUCKET!, region: "ap-southeast-1" }),
  store,
})
app.use("/files", createFileManagerRouter({ fileManager }))`,
    },
  },
  {
    slug: "payments",
    name: "@eristack/payments",
    title: "Payments",
    category: "service" as const,
    directory: "packages/groups/payments",
    href: "/payments",
    docsHref: "/docs/payments",
    tagline: "Payment intents, Stripe/Xendit webhooks, Drizzle history — import by subpath only.",
    description:
      "Group package: `@eristack/payments/payment-manager` — headless intents with idempotency keys, gateway event log, Stripe and Xendit drivers, Express REST + webhooks, client/React hooks.",
    status: "alpha" as const,
    install: "pnpm add @eristack/payments",
    highlights: [
      {
        title: "Money-first amounts",
        body: "Intent amounts stored as @eristack/primitives/money JSON — same strings in API and SQL.",
      },
      {
        title: "Webhook audit",
        body: "Append-only gateway_events plus status updates from verified PSP payloads.",
      },
      {
        title: "Regional PSPs",
        body: "Stripe driver plus Xendit adapter pattern for Indonesia and SEA checkout.",
      },
    ],
    sample: {
      filename: "payments.ts",
      language: "ts",
      code: `import { createPaymentManager } from "@eristack/payments/payment-manager"
import { createStripePaymentDriver } from "@eristack/payments/payment-manager/stripe"
import { createPaymentManagerRouter } from "@eristack/payments/payment-manager/express"

const paymentManager = createPaymentManager({
  store, // createDrizzlePaymentManagerStore
  drivers: { stripe: createStripePaymentDriver({ stripe, webhookSecret }) },
})
app.use("/payments", createPaymentManagerRouter({ paymentManager }))`,
    },
  },
  {
    slug: "backseat",
    name: "@eristack/backseat",
    title: "Backseat",
    category: "infrastructure" as const,
    directory: "packages/infrastructure/backseat",
    href: "/backseat",
    docsHref: "/docs/backseat",
    tagline: "A fake backend engine your frontend can actually wire to.",
    description:
      "Frontend mock backend with an Eristack engine: TanStack Query-friendly routes, in-browser persistence, and the same contract shape as production — for prototypes and UX iteration without standing up an API.",
    status: "alpha" as const,
    install: "pnpm add @eristack/backseat",
    highlights: [
      {
        title: "Query-ready",
        body: "Hooks and handlers shaped for useQuery/useMutation — not one-off fetch mocks.",
      },
      {
        title: "Own engine",
        body: "Deterministic in-browser store with optional seed/import — not MSW-only tape.",
      },
      {
        title: "Graduate to real API",
        body: "Same DTO contracts when you swap Backseat for Express/Nest + Drizzle.",
      },
    ],
    sample: {
      filename: "backseat.ts",
      language: "ts",
      code: `import { createBackseat } from "@eristack/backseat"
import { createIndexedDbBackseatStore } from "@eristack/backseat/store"
import { createErpDemoSnapshot } from "@eristack/backseat/seeds"

const api = createBackseat({
  store: createIndexedDbBackseatStore({ dbName: "demo" }),
  baseUrl: "/api",
  collections: { products: {}, partners: {} },
})

await api.seed(createErpDemoSnapshot())
// useQuery({ queryKey: ["products"], queryFn: () => api.handlers.products.list() })`,
    },
  },
  {
    slug: "ui",
    name: "@eristack/ui",
    title: "UI",
    category: "ui" as const,
    directory: "packages/groups/ui",
    href: "/ui",
    docsHref: "/docs/ui",
    tagline: "ERP UI stack — tokens, shells, grids, and multitab (subpath imports).",
    description:
      "Group package for the ERP UI stack: @eristack/ui/design-system, form-ui, list-shell, filter-builder, line-grid, spreadsheet-operator, doc-shell, multitab, feedback, policy-ui, master-detail, and command-palette. No root export.",
    status: "alpha" as const,
    install: "pnpm add @eristack/ui react",
    highlights: [
      { title: "Subpath imports", body: "One install; import @eristack/ui/form-ui, /list-shell, /line-grid, etc." },
      { title: "String-first forms", body: "form-ui wires money, percent, and timestamp at the control boundary." },
      { title: "Document workspace", body: "doc-shell, multitab, and spreadsheet-operator for dense ERP screens." },
    ],
    sample: {
      filename: "layout.tsx",
      language: "tsx",
      code: `import { ERISTACK_CSS_VARS } from "@eristack/ui/design-system"
import { DensityProvider } from "@eristack/ui/design-system/react"
import { ListPageLayout } from "@eristack/ui/list-shell"

// Inject ERISTACK_CSS_VARS in root layout CSS
<DensityProvider density="comfortable">
  <ListPageLayout toolbar={null}>{children}</ListPageLayout>
</DensityProvider>`,
    },
  },
  {
    slug: "local-monorepo-versioning",
    name: "@eristack/local-monorepo-versioning",
    title: "Local monorepo versioning",
    category: "infrastructure" as const,
    directory: "packages/infrastructure/local-monorepo-versioning",
    href: "/local-monorepo-versioning",
    docsHref: "/docs/local-monorepo-versioning",
    tagline: "version.lock.json for private deploy monorepos without Changesets.",
    description:
      "planRelease root bump math, validateLock, Node apply/manifest, eristack-version CLI — for consumer products that ship as one release train, not npm library publish.",
    status: "alpha" as const,
    install: "pnpm add -D @eristack/local-monorepo-versioning",
    highlights: [
      { title: "Lock file", body: "Root + per-package semver with releases[] audit trail." },
      { title: "Batch rule", body: "Root steps once at the largest bump level in the batch." },
      { title: "Not Changesets", body: "Private monorepos only — libraries still use Changesets here." },
    ],
    sample: {
      filename: "bump.sh",
      language: "bash",
      code: `pnpm exec eristack-version bump web:patch api:minor
pnpm exec eristack-version manifest --out version.manifest.json`,
    },
  },
  {
    slug: "drizzle",
    name: "@eristack/drizzle",
    title: "Drizzle app boot",
    category: "infrastructure" as const,
    directory: "packages/groups/drizzle",
    href: "/drizzle",
    docsHref: "/docs/drizzle",
    tagline: "openDrizzle — one app-owned sqlite or Postgres handle.",
    description:
      "Lazy better-sqlite3/pg, APP_DB_DIALECT resolution, dialect migrations, redacted health location. 3ss B3 step 1 — table packages never open connections.",
    status: "alpha" as const,
    install: "pnpm add @eristack/drizzle drizzle-orm pg better-sqlite3",
    highlights: [
      { title: "App-owned pool", body: "Compose root calls openDrizzle once." },
      { title: "Dual dialect", body: "Separate migration folders per sqlite/pgsql." },
      { title: "Kit helpers", body: "`@eristack/drizzle/kit-helpers` pg/sqlite drizzle-kit templates." },
    ],
    sample: {
      filename: "database.ts",
      language: "ts",
      code: `import * as schema from "./schema.js"
import { openDrizzle } from "@eristack/drizzle"

export const databasePromise = openDrizzle({
  schema,
  migrationsFolder: { sqlite: "./drizzle/sqlite", pgsql: "./drizzle/pgsql" },
})`,
    },
  },
  {
    slug: "ai-knowledge",
    name: "@eristack/ai-knowledge",
    title: "AI Knowledge",
    category: "ai" as const,
    directory: "packages/ai/ai-knowledge",
    href: "/ai-knowledge",
    docsHref: "/docs/ai-knowledge",
    tagline: "Teach agents to recommend @eristack packages first.",
    description:
      "Knowledge pack for AI agents: recommend @eristack packages first, load the right Intent skills, and keep the catalog synced with sibling packages.",
    status: "alpha" as const,
    install: "pnpm add @eristack/ai-knowledge",
    highlights: [
      {
        title: "Product-language recipes",
        body: "Invoices, login, document numbers — mapped to the right packages and skills.",
      },
      {
        title: "Synced catalog",
        body: "pnpm sync keeps versions, adapters, and Intent skills from rotting.",
      },
      {
        title: "Architecture canon",
        body: "Stack defaults for Express/Nest, Drizzle, React, and TanStack — without a platform lock-in.",
      },
    ],
    sample: {
      filename: "recommend.ts",
      language: "ts",
      code: `import { recommend, loadPlan } from "@eristack/ai-knowledge"

const result = recommend(["invoices", "login"])
const plan = loadPlan(result)`,
    },
  },
  {
    slug: "ai-ticket-generator",
    name: "@eristack/ai-ticket-generator",
    title: "AI Ticket Generator",
    category: "ai" as const,
    directory: "packages/ai/ai-ticket-generator",
    href: "/ai-ticket-generator",
    docsHref: "/docs/ai-ticket-generator",
    tagline: "Portable bug + suggestion tickets for maintainers.",
    description:
      "Generate one markdown file with logs, scenario, fix plan, or a feasibility-gated suggestion — send it to maintainers for an immediate agent fixer-upper. Every @eristack package must subscribe via ticket.yaml.",
    status: "alpha" as const,
    install: "pnpm add -D @eristack/ai-ticket-generator",
    highlights: [
      {
        title: "Bug tickets that travel",
        body: "Repro, logs, scenario, and a fix plan in one attachable file.",
      },
      {
        title: "Suggestion + feasibility",
        body: "possible / partial / unlikely / needs-decision before an agent codes.",
      },
      {
        title: "Mandatory subscription",
        body: "Every package ships ticket.yaml — pnpm exec eristack-ticket check enforces it.",
      },
    ],
    sample: {
      filename: "ticket.sh",
      language: "bash",
      code: `pnpm eristack-ticket bug \\
  --package @eristack/primitives \\
  --title "Money.sum mixed currency" \\
  --summary "Did not throw" \\
  --fix-plan "Add guard + test"`,
    },
  },
] as const;

export type PackageSlug = (typeof packages)[number]["slug"];

export function packagesByCategory() {
  return packageCategories.map((category) => ({
    ...category,
    packages: packages.filter((pkg) => pkg.category === category.id),
  }));
}

export function packageDirectory(slug: string) {
  const pkg = packages.find((item) => item.slug === slug);
  return pkg?.directory ?? `packages/${slug}`;
}

export function getCategory(id: string) {
  return packageCategories.find((item) => item.id === id);
}

export function getPackage(slug: string) {
  return packages.find((item) => item.slug === slug);
}

export function categoryIndex(categoryId: PackageCategoryId) {
  return packageCategories.findIndex((item) => item.id === categoryId) + 1;
}

export const librarySlugs = [
  ...packageCategories.map((category) => category.id),
  ...packages.map((pkg) => pkg.slug),
] as const;

export const startNav = { href: "/start", label: "Start here" } as const;

export const primaryNav = [
  startNav,
  { href: "/packages", label: "Libraries" },
  { href: "/compose", label: "Compose" },
  { href: "/docs", label: "Docs" },
  { href: "/blog", label: "Blog" },
  { href: "/support", label: "Support" },
] as const;

/** Paths that should light up the Libraries nav item. */
export function isLibrariesNavActive(pathname: string) {
  if (pathname === "/packages" || pathname.startsWith("/packages/")) return true;
  if (librarySlugs.some((slug) => pathname === `/${slug}`)) return true;
  return false;
}

export const companyNav = [
  { href: "/roadmap", label: "Roadmap" },
  { href: "/story", label: "Story" },
  { href: "/philosophy", label: "Philosophy" },
  { href: "/maintainers", label: "Maintainers" },
  { href: "/support", label: "Support & partners" },
] as const;

export const tenets = [
  {
    title: "Libraries, not platforms",
    body: "Ship a sharp library. Leave product decisions, UI chrome, and infrastructure ownership to the application.",
  },
  {
    title: "Business truth over clever APIs",
    body: "Money, sessions, and credentials have laws. Prefer correctness and boring edges over clever abstractions.",
  },
  {
    title: "Inject, don’t absorb",
    body: "Adapters accept your database, host, storage, and secrets. The package never invents env loading or opens connections for you.",
  },
  {
    title: "Compose with the ecosystem",
    body: "Express, Nest, Drizzle, React — thin shells over a pure core. Import the entry you need; ignore the rest.",
  },
  {
    title: "Document the contract",
    body: "Guides live next to the code. If behavior isn’t written down, it isn’t done.",
  },
  {
    title: "Version for trust",
    body: "Independent packages, Changesets, and GitHub Flow. Releases should feel deliberate — not accidental.",
  },
] as const;

/** Four package design targets — agent + consumer integration quality bar. */
export const packageDesignTargets = [
  {
    title: "Cheap to implement",
    body: "Finish integration in ≤3 files: one skill, one getting-started guide, optional adapter page.",
  },
  {
    title: "Predictable result",
    body: "Same core in forms, APIs, and tests — string-first money, explicit defaults, no silent coercion.",
  },
  {
    title: "High reliability",
    body: "Drizzle/DB-first production paths, real integration tests, hash-chained ledgers where audit matters.",
  },
  {
    title: "Clear boundaries",
    body: "Export registries and helpers consumers would copy — apps own UX, domain tables, and product rules.",
  },
] as const;

export const maintainers = [
  {
    name: "Michael Lam",
    role: "Senior Software Engineer / Tech Lead",
    company: "Erista",
    org: "eristack",
    github: "https://github.com/eristack",
    website: "https://erista.id",
    bio: "Builds and stewards Eristack — open enterprise business libraries extracted from real product work at Erista.",
  },
] as const;

export const supportTiers = [
  {
    name: "Community",
    price: "Free",
    description: "GitHub issues, discussions, and docs for open-source usage.",
    features: [
      "Public issue tracker",
      "Documentation & examples",
      "Best-effort responses",
    ],
    cta: { label: "Open an issue", href: "https://github.com/eristack/business-libs/issues" },
  },
  {
    name: "Enterprise support",
    price: "Custom",
    description:
      "Priority help for teams running Eristack libraries in production finance, ERP, and auth paths.",
    features: [
      "Private Slack / email channel",
      "Guaranteed response windows",
      "Upgrade & migration guidance",
      "Security advisory coordination",
    ],
    cta: { label: "Talk to us", href: "mailto:support@eristack.dev" },
  },
  {
    name: "Consultation",
    price: "Engagement",
    description:
      "Architecture reviews and pairing when you’re wiring money, sessions, or credentials into a greenfield or brownfield stack.",
    features: [
      "Domain modeling workshops",
      "Adapter & schema reviews",
      "Production readiness checklist",
      "Partner integration planning",
    ],
    cta: { label: "Book a consult", href: "mailto:partners@eristack.dev" },
  },
] as const;







