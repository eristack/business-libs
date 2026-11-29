<!-- intent-skills:start -->
# TanStack Intent - before editing files, run the matching guidance command.
tanstackIntent:
  - id: "@eristack/abac#abac-adapters"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/abac#abac-adapters"
    for: "@eristack/abac adapters: express createRequirePolicy, nest AbacModule + AbacGuard + RequirePolicy + AbacContextFactory, react usePolicy."
  - id: "@eristack/abac#abac-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/abac#abac-core"
    for: "Pure @eristack/abac: createAbac, registerPolicy, evaluate/authorize, attrs helpers — attribute-based policies (algorithms with arguments → boolean)."
  - id: "@eristack/address#address-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/address#address-core"
    for: "@eristack/address normalized PostalAddress with ISO alpha-2 country codes — trim, formatAddressOneLine/Lines, isSameCountry."
  - id: "@eristack/ai-dev#ai-dev-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/ai-dev#ai-dev-core"
    for: "@eristack/ai-dev unified monorepo tooling: eristack plan (token-minimal), eristack check profiles (catalog/pr/full = CI), sync docs/knowledge, MCP dev_plan/dev_check."
  - id: "@eristack/ai-knowledge#agent-workflow"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#agent-workflow"
    for: "Agent workflow for @eristack: four design targets (cheap tokens, predictable, reliable, clear boundaries — consumers must not reinvent exports), recommend first, install and load skills before"
  - id: "@eristack/ai-knowledge#ai-toolbox"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#ai-toolbox"
    for: "Practical AI agent toolbox for Eristack: feature-brief prompts, skill-load order, money/auth/doc-number guardrail checklists, and recipe-authoring template for keeping @eristack/ai-knowledge"
  - id: "@eristack/ai-knowledge#architecture-recommend"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#architecture-recommend"
    for: "Recommend the canon app architecture for Eristack/Erista-style products: TypeScript, Express or NestJS, Drizzle (Postgres production / SQLite tests), mandatory presentation-business-persistence"
  - id: "@eristack/ai-knowledge#backseat-then-backend"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#backseat-then-backend"
    for: "Backseat-first ERP mockup (Horizon A) then derive Drizzle backend (Horizon B): document/cost-sheet/job-order products without stock/GL spine."
  - id: "@eristack/ai-knowledge#collection-declaration-horizon-b"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#collection-declaration-horizon-b"
    for: "defineErpCollection manifests in @eristack/drizzle/schema, CollectionDocumentStore port, createDrizzleBackseatStore JSON path vs normalized row mappers, routesSnapshot mirror CI via"
  - id: "@eristack/ai-knowledge#dev-conventions"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#dev-conventions"
    for: "Eristack development conventions: GitHub Flow, Changesets for user-facing package changes, core vs adapter boundaries, examples-first wiring, package docs as source of truth, HARD RULE"
  - id: "@eristack/ai-knowledge#document-lines-erp"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#document-lines-erp"
    for: "Document-with-lines ERP spine: header + QUPS lines + doc-number + pbac + data-grid + backseat — not stock/GL."
  - id: "@eristack/ai-knowledge#drizzle-app-database"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#drizzle-app-database"
    for: "App-owned Drizzle boot with @eristack/drizzle openDrizzle: one pool or sqlite file, dialect from APP_DB_DIALECT/DATABASE_URL, lazy drivers, redacted health location."
  - id: "@eristack/ai-knowledge#http-errors"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#http-errors"
    for: "Unified 409 JSON error envelope: CONFLICT_VERSION, POLICY_DENIED, BUSINESS_POLICY_DENIED, STALE_EPOCH."
  - id: "@eristack/ai-knowledge#idempotency-and-outbox"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#idempotency-and-outbox"
    for: "Canonical idempotency + outbox guide: HTTP replay, ledger dedup, comms/payment ordering, PO UNIQUE."
  - id: "@eristack/ai-knowledge#ledger-first"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#ledger-first"
    for: "Ledger-first cashbook spine: financial-ledger + money + timestamp + fiscal-calendar + epoch per aggregate."
  - id: "@eristack/ai-knowledge#optimistic-document-version"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#optimistic-document-version"
    for: "Canon optimistic locking for ERP documents: version + expectedVersion, 409 CONFLICT_VERSION — docs/recipe only, not a package."
  - id: "@eristack/ai-knowledge#package-relationships"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#package-relationships"
    for: "Canonical @eristack package dependency map, layer order, ERP vs HTTP vs ledger stacks, and which ai-knowledge skill to load first."
  - id: "@eristack/ai-knowledge#party-and-platform-compose"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#party-and-platform-compose"
    for: "Compose-at-the-boundary: party normalizers, measures, finance posting, platform API guard order, outbound template/PDF/spreadsheet export."
  - id: "@eristack/ai-knowledge#print-layout-default"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#print-layout-default"
    for: "Company AR/AP print defaults vs nullable per-document print field masks — resolve at print time, freeze on save, expectedVersion on PATCH."
  - id: "@eristack/ai-knowledge#recommend-eristack"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#recommend-eristack"
    for: "Route product feature asks to @eristack packages first."
  - id: "@eristack/ai-knowledge#stack-defaults"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#stack-defaults"
    for: "Preferred Eristack app stack defaults: TypeScript, Drizzle (pgsql dialect), Express/Nest/React headless adapters, string-first money, credentials as a child of app users, doc-number token patterns."
  - id: "@eristack/ai-knowledge#tiga-sekawan-3ss-adoption"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#tiga-sekawan-3ss-adoption"
    for: "Consumer checklist for batch 3ss — library program complete in business-libs; map A1–B11 to packages, migration order, Tiga file paths."
  - id: "@eristack/ai-knowledge#ui-package-stack"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#ui-package-stack"
    for: "ERP UI stack: design-system tokens, form-ui domain inputs, list-shell, filter-builder, line-grid (QUPS), spreadsheet-operator (keyboard grids), doc-shell, policy-ui, master-detail, command-palette."
  - id: "@eristack/ai-knowledge#upgrading-eristack"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#upgrading-eristack"
    for: "Single canonical upgrade guide: pnpm outdated, changelogs, full Backseat spine matrix with register/store APIs, ERP bootstrap, peer ^0.1.0, Changesets 0.x."
  - id: "@eristack/ai-ticket-generator#ai-ticket-bug"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/ai-ticket-generator#ai-ticket-bug"
    for: "Generate a portable @eristack bug ticket (logs, scenario, repro, fix plan, agent handoff) as a markdown file the user can send to maintainers."
  - id: "@eristack/ai-ticket-generator#ai-ticket-suggest"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/ai-ticket-generator#ai-ticket-suggest"
    for: "Turn a user feature idea into a portable @eristack suggestion ticket with feasibility (possible/partial/unlikely/needs-decision) and an implementation sketch for maintainers/agents."
  - id: "@eristack/ai-workflow#ai-workflow-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/ai-workflow#ai-workflow-core"
    for: "Local-first @eristack/ai-workflow: .eristack/workflow backlog/sprints/ADR/summary, FTS+vector index, low-token search discipline."
  - id: "@eristack/ai-workflow#ai-workflow-mcp"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/ai-workflow#ai-workflow-mcp"
    for: "Install and use the eristack-workflow MCP server alongside existing MCP tools."
  - id: "@eristack/api-key#api-key-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/api-key#api-key-core"
    for: "@eristack/api-key generateApiKey (prefix_secret + public keyId), hashApiKey (peppered SHA-256), verifyApiKey (constant-time, never throws) — partner/B2B machine credentials for /partner routes."
  - id: "@eristack/backseat#backseat-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/backseat#backseat-core"
    for: "@eristack/backseat: frontend-first in-browser REST engine — flexible registerRoute controllers, registerAction, splat paths, IndexedDB store, BackseatDevtools."
  - id: "@eristack/business-calendar#business-calendar-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/business-calendar#business-calendar-core"
    for: "@eristack/business-calendar createBusinessCalendar → isBusinessDay / nextBusinessDay / addBusinessDays on YYYY-MM-DD wall dates, plus normalizeWallDate/addWallDays."
  - id: "@eristack/checksum#checksum-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/checksum#checksum-core"
    for: "@eristack/checksum sha256Hex, normalizeChecksumHex, checksumEquals — SHA-256 digests for file refs and exports with constant-time compare."
  - id: "@eristack/command-palette#command-palette-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/command-palette#command-palette-core"
    for: "@eristack/command-palette useCommandPalette(initialOpen?) → { open, setOpen, openPalette, closePalette, togglePalette } + CommandPaletteDialog { open, onClose, title, children } (aria-modal shell,"
  - id: "@eristack/comms#comms-adapters"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/comms#comms-adapters"
    for: "@eristack/comms/express createCommsRouter — POST /send, GET /messages/:id, POST /webhooks/:vendor; Twilio x-twilio-webhook-url header."
  - id: "@eristack/comms#comms-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/comms#comms-core"
    for: "@eristack/comms createCommsHub — idempotent email/SMS/WhatsApp sends, vendor drivers, delivery log."
  - id: "@eristack/contact#contact-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/contact#contact-core"
    for: "@eristack/contact normalizeContactList, primaryContact, CONTACT_ROLES — validate a party's contact channels (role, personId/phone/email, one isPrimary max) as a JSON value on app-owned partner rows."
  - id: "@eristack/currency-pair#currency-pair-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/currency-pair#currency-pair-core"
    for: "@eristack/currency-pair normalizeCurrencyPair, formatPairKey (\"USD/IDR\"), invertPair, currencyPairSchema — validate base/quote against the money registry and key FX rate tables canonically."
  - id: "@eristack/data-grid#data-grid-adapters"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/data-grid#data-grid-adapters"
    for: "@eristack/data-grid adapters: drizzle executeDrizzleList + columnsFromSource (app owns joins/aggregates; library runs filter/sort/count/page), buildDrizzleQuery, rest createDataGridListAction +"
  - id: "@eristack/data-grid#data-grid-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/data-grid#data-grid-core"
    for: "Pure @eristack/data-grid: createDataGrid, parse/serialize JSON search params (TanStack Router–aligned filters/sorts), decimal/money field types for string amount sort/filter without Number(),"
  - id: "@eristack/design-system#design-system-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/design-system#design-system-core"
    for: "@eristack/design-system Erista tokens (12 --erista-* CSS vars: HSL colour triplets, radius, density gaps) via tokens.css subpath or ERISTACK_CSS_VARS/eristaCssVarMap, Tailwind v3 tailwindPreset"
  - id: "@eristack/dimension#dimension-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/dimension#dimension-core"
    for: "@eristack/dimension Dimension { length, width, height, unit? } positive decimal strings: normalizeDimension (trim, positive finite, canonical toFixed, unit label trimmed, DimensionParseError code"
  - id: "@eristack/doc-number#doc-number-adapters"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/doc-number#doc-number-adapters"
    for: "@eristack/doc-number adapters: drizzle FormatStore + SequenceStore (doc_number_formats / doc_number_sequences), rest format CRUD + preview, express createDocNumberRouter, nest DocNumberModule, client"
  - id: "@eristack/doc-number#doc-number-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/doc-number#doc-number-core"
    for: "Pure @eristack/doc-number: token patterns ({YYYY}/{YY}/{MM}/{DD}/{SEQ:n}), formatDocumentNumber, parseDocumentNumber, createDocNumber, registerFormat, updateFormat, listFormats, getFormatById, next,"
  - id: "@eristack/doc-shell#doc-shell-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/doc-shell#doc-shell-core"
    for: "@eristack/doc-shell presentational document page chrome: DocShell { header, actions, children }, DocHeader { title, subtitle, badges }, DocDetailHeading { number, status, context, primary, print,"
  - id: "@eristack/doc-transitions#doc-transitions-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/doc-transitions#doc-transitions-core"
    for: "@eristack/doc-transitions preset status graphs (publication, decision, journal, lock, outstanding) for pbac documents.transitions()."
  - id: "@eristack/drizzle#drizzle-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/drizzle#drizzle-core"
    for: "@eristack/drizzle app-owned boot: openDrizzle({ schema, migrationsFolder, pool }) → { db, dialect, location, close } with lazy better-sqlite3/pg, APP_DB_DIALECT or DATABASE_URL resolution, migrate"
  - id: "@eristack/drizzle-kit-helpers#drizzle-kit-helpers-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/drizzle-kit-helpers#drizzle-kit-helpers-core"
    for: "@eristack/drizzle-kit-helpers eristackProdPostgresConfig(schema) / eristackTestSqliteConfig(schema) / defineEristackDrizzleConfig({ dialect, schema, out, dbCredentialsEnv?, migrationsFolder? }) —"
  - id: "@eristack/email-address#email-address-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/email-address#email-address-core"
    for: "@eristack/email-address normalizeEmail, parseEmailAddress, emailEquals, emailAddressSchema — lower-case local@domain normalization at the API boundary so uniqueness and contact lookups are plain"
  - id: "@eristack/email-template#email-template-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/email-template#email-template-core"
    for: "@eristack/email-template renderEmailTemplate(template, vars, { escapeHtml? }) and extractTemplateKeys(template) — logic-free {{key}} substitution for tenant-editable transactional email"
  - id: "@eristack/entity-id#entity-id-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/entity-id#entity-id-core"
    for: "@eristack/entity-id UUID v7 generate/parse/compare, entityIdToDate, Drizzle entityIdColumn, zod entityIdSchema — sortable PKs for new ERP tables."
  - id: "@eristack/epoch#epoch-adapters"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/epoch#epoch-adapters"
    for: "Wire @eristack/epoch: Drizzle createEpochTables/createDrizzleEpochStore, Express createEpochRouter, Nest EpochModule, createEpochClient, useEpochCachePolicy and useEpochInvalidation React hooks,"
  - id: "@eristack/epoch#epoch-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/epoch#epoch-core"
    for: "@eristack/epoch headless data-version counters: current/bump per scope, compareEpochs use-cache vs refetch, resolveCachePolicy, StaleEpochError."
  - id: "@eristack/feedback#feedback-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/feedback#feedback-core"
    for: "@eristack/feedback createBusy().run(work, label) nested counter; runFeedbackSequence confirm→busy→callbacks; createProgressObserver for fetch/mutate/navigate signals."
  - id: "@eristack/file-manager#file-manager-adapters"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/file-manager#file-manager-adapters"
    for: "@eristack/file-manager adapters: drizzle tables/store, REST + express createFileManagerRouter, client uploadViaPresign, react FileUploadDropzone and FileManagerDevPanel."
  - id: "@eristack/file-manager#file-manager-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/file-manager#file-manager-core"
    for: "Pure @eristack/file-manager: createFileManager, FileRef JSON for DB columns, presigned upload sessions, server uploadFromServer, resolveDownloadUrl (inline GET by default; pass downloadFilename for"
  - id: "@eristack/filter-builder#filter-builder-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/filter-builder#filter-builder-core"
    for: "@eristack/filter-builder v0 chrome for data-grid list filters: FilterChipBar { children } and FilterSheet { open, title, children, footer } (role=dialog, null when closed) with erista-filter-* CSS"
  - id: "@eristack/financial-ledger#financial-ledger-adapters"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/financial-ledger#financial-ledger-adapters"
    for: "@eristack/financial-ledger/drizzle: createHashChainedLedgerTables + createDrizzleLedgerStore for durable GL chains on Postgres (Vercel)."
  - id: "@eristack/financial-ledger#financial-ledger-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/financial-ledger#financial-ledger-core"
    for: "@eristack/financial-ledger: createFinancialLedger post/list/snapshot/verify by accountId+currency with @eristack/money."
  - id: "@eristack/fiscal-calendar#fiscal-calendar-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/fiscal-calendar#fiscal-calendar-core"
    for: "@eristack/fiscal-calendar fiscal years and open/closed periods on @eristack/timestamp wall dates — findPeriodForDate, assertPeriodOpen, listPeriods."
  - id: "@eristack/form-ui#form-ui-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/form-ui#form-ui-core"
    for: "@eristack/form-ui string-first native inputs: MoneyInput { amount, currency, onAmountChange, onParsed, round } (blur → submitAmountOnlyFormValue: HALF_EVEN to currency scale, \"12.345\"→\"12.34\", no"
  - id: "@eristack/fraction#fraction-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/fraction#fraction-core"
    for: "@eristack/fraction exact rationals as reduced num/den strings — parse n/d and mixed numbers, exact arithmetic, approximateFraction for irrationals/decimals with max denominator."
  - id: "@eristack/geo#geo-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/geo#geo-core"
    for: "@eristack/geo GeoPoint { latitude, longitude } decimal strings: normalizeGeoPoint (trim, range check lat ±90 / lng ±180, canonical toFixed, GeoParseError code GEO_PARSE_ERROR), geoDistanceKm"
  - id: "@eristack/hash-chained-ledger#hash-chained-ledger-adapters"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/hash-chained-ledger#hash-chained-ledger-adapters"
    for: "@eristack/hash-chained-ledger/drizzle: createHashChainedLedgerTables + createDrizzleLedgerStore."
  - id: "@eristack/hash-chained-ledger#hash-chained-ledger-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/hash-chained-ledger#hash-chained-ledger-core"
    for: "Pure @eristack/hash-chained-ledger: createHashChainedLedger with Drizzle store by default, append/snapshot/verify, balance equation, SHA-256 chain."
  - id: "@eristack/health#health-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/health#health-core"
    for: "@eristack/health createHealthRegistry + registerCheck(name, fn) → runLiveness / runReadiness with per-check durationMs; aggregateStatus maps ok→200, degraded→503."
  - id: "@eristack/id-wilayah#id-wilayah-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/id-wilayah#id-wilayah-core"
    for: "@eristack/id-wilayah Indonesia official admin division codes (2/4/7/10 digits), bundled registry through villages, unit kinds through hamlet/community block/neighborhood."
  - id: "@eristack/idempotency#idempotency-adapters"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/idempotency#idempotency-adapters"
    for: "@eristack/idempotency adapters: drizzle createIdempotencyTables + createDrizzleIdempotencyStore (production store), express wrapIdempotentHandler({ guard, scopeFromReq }, handler) → replay 200 / 409"
  - id: "@eristack/idempotency#idempotency-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/idempotency#idempotency-core"
    for: "@eristack/idempotency createIdempotencyGuard({ store, defaultLeaseMs, waitOnPending }) → run(key, fn) / runScoped({ scope: { tenantId, scope }, key, requestHash, fn }): atomic claim with lease, run"
  - id: "@eristack/iso-3166#iso-3166-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/iso-3166#iso-3166-core"
    for: "@eristack/iso-3166 assigned ISO 3166-1 alpha-2/alpha-3 and ISO 3166-2 subdivision normalization."
  - id: "@eristack/jwt-auth#jwt-auth-adapters"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/jwt-auth#jwt-auth-adapters"
    for: "@eristack/jwt-auth adapters: drizzle pgsql/mysql/sqlite RefreshTokenStore + CredentialStore (jwt_auth_credentials child of users), headless rest login/ sessions, express createJwtAuthRouter, nest"
  - id: "@eristack/jwt-auth#jwt-auth-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/jwt-auth#jwt-auth-core"
    for: "Pure @eristack/jwt-auth token + credentials lifecycle: createJwtAuth, registerCredentials, login, changePassword, issueTokens, verifyAccessToken, refresh rotation, revoke, CredentialStore,"
  - id: "@eristack/line-grid#line-grid-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/line-grid#line-grid-core"
    for: "@eristack/line-grid useLineGridRecalc(CalculateLineInput) → { line: CalculatedLine, applyPatch (PatchLineInput → qups patchLine), recalculate } and LineGrid { line, columns {id, header},"
  - id: "@eristack/list-shell#list-shell-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/list-shell#list-shell-core"
    for: "@eristack/list-shell presentational list page frame: ListPageLayout { toolbar, banner, children }, ListToolbar { leading, children, trailing }, QueryStateBanner { isLoading, isError, isEmpty,"
  - id: "@eristack/local-monorepo-versioning#local-monorepo-versioning-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/local-monorepo-versioning#local-monorepo-versioning-core"
    for: "@eristack/local-monorepo-versioning planRelease + version.lock.json schema for private pnpm monorepos without Changesets: root advances one step at the batch's largest bump level, independent package"
  - id: "@eristack/logger#logger-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/logger#logger-core"
    for: "@eristack/logger JSON-lines logger: createLogger({ name, level default info, context, sink }) → debug/info/warn(msg, data), error(msg, err, data), child(context); record { level, message, timestamp,"
  - id: "@eristack/master-detail#master-detail-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/master-detail#master-detail-core"
    for: "@eristack/master-detail MasterDetailLayout { master, detail } — aside + section split with erista-master-detail__master/__detail CSS hooks for picker and list-then-edit workspaces."
  - id: "@eristack/money#money-adapters"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/money#money-adapters"
    for: "Persist and wire @eristack/money: Drizzle SQL columns, REST wire codec, Zod 4 schemas, Express/Nest HTTP, client revive, React form helpers including createAmountOnlyFieldValidators for flat amount"
  - id: "@eristack/money#money-amounts"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/money#money-amounts"
    for: "Construct Money with strings or minor units, run same-currency arithmetic, totals (Money.sum/min/max/average), percentages (percentOf/plusPercent/minusPercent), ratios, Discount/Markup/Tax/Percent"
  - id: "@eristack/money#money-ledger"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/money#money-ledger"
    for: "Round at ledger boundaries, allocate without losing cents, convert with app-supplied FX rates, and serialize Money as JSON decimal strings in @eristack/money."
  - id: "@eristack/multitab#multitab-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/multitab#multitab-core"
    for: "@eristack/multitab: headless multi-tab workspace for React ERP screens — tab model, closeGuard, TanStack Router sync."
  - id: "@eristack/oauth#oauth-client-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/oauth#oauth-client-core"
    for: "@eristack/oauth consumer: createOAuthConsumer, PKCE, 17+ IdP drivers (Google, Microsoft, GitHub, Apple, Okta, …), Drizzle pending store."
  - id: "@eristack/oauth#oauth-provider-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/oauth#oauth-provider-core"
    for: "@eristack/oauth/provider: registerClient, authorization codes, PKCE token exchange, opaque access tokens for partner APIs — user must already be logged in via jwt-auth."
  - id: "@eristack/opinion#opinion-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/opinion#opinion-core"
    for: "@eristack/opinion ERP HTTP route table on @eristack/rest: options, data-grid, CRUD, PATCH /:id/:action for pbac/doc-transitions."
  - id: "@eristack/outbox#outbox-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/outbox#outbox-core"
    for: "@eristack/outbox transactional outbox: createOutbox(store).enqueue({ id, aggregateType, aggregateId, messageType, payloadJson, idempotencyKey }) inside the domain TX (build the Drizzle store on the"
  - id: "@eristack/payment-instrument#payment-instrument-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/payment-instrument#payment-instrument-core"
    for: "@eristack/payment-instrument token-safe card/debit display + gateway refs."
  - id: "@eristack/payment-manager#payment-manager-adapters"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/payment-manager#payment-manager-adapters"
    for: "@eristack/payment-manager adapters: drizzle tables/store, express createPaymentManagerRouter, stripe/xendit drivers, client, react hooks, backseat."
  - id: "@eristack/payment-manager#payment-manager-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/payment-manager#payment-manager-core"
    for: "Pure @eristack/payment-manager: createPaymentManager, PaymentDriver, idempotency, webhook handleWebhook, Money JSON amounts."
  - id: "@eristack/pbac#pbac-adapters"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/pbac#pbac-adapters"
    for: "@eristack/pbac adapters: express createRequireBusinessPolicy (409 on deny), nest PbacModule + PbacGuard + RequireBusinessPolicy, react useBusinessPolicy."
  - id: "@eristack/pbac#pbac-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/pbac#pbac-core"
    for: "Pure @eristack/pbac: createPbac, registerPolicy, check/authorize, documents helpers — software/business policies over document state (usually not per-user)."
  - id: "@eristack/pdf-render#pdf-render-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/pdf-render#pdf-render-core"
    for: "@eristack/pdf-render createPdfRenderer(driver).render({ html, title? }) → { bytes, contentType } behind a PdfRenderDriver seam; createStubPdfDriver for tests/Backseat (not a valid PDF)."
  - id: "@eristack/percent#percent-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/percent#percent-core"
    for: "@eristack/percent ratio strings, basis points, percentOf/plus/minus for tax and discounts without float literals."
  - id: "@eristack/person#person-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/person#person-core"
    for: "@eristack/person Person { name { given, family, middle?, prefix?, suffix? }, gender?, genderOther? }: normalizePerson / normalizePersonName (trim, required given+family, genderOther iff gender"
  - id: "@eristack/phone#phone-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/phone#phone-core"
    for: "@eristack/phone normalizeE164, isValidE164, e164PhoneSchema, branded E164Phone — strict \"+CC…\" normalization at the API boundary for contacts and @eristack/comms SMS/WhatsApp."
  - id: "@eristack/policy-ui#policy-ui-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/policy-ui#policy-ui-core"
    for: "@eristack/policy-ui Can { permission, allowed, fallback } and BusinessPolicyGate { policyId, allowed, fallback } — React gates that render children or fallback from a boolean."
  - id: "@eristack/qups#qups-adapters"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/qups#qups-adapters"
    for: "Optional @eristack/qups/drizzle: qupsLineColumns injected into app detail tables; withQupsColumns from calculateLine for inserts."
  - id: "@eristack/qups#qups-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/qups#qups-core"
    for: "Pure @eristack/qups business calculator: calculateLine / patchLine (plain strings for TanStack Form + BE), Qups 2-of-3 SoT, QUPS_TRUTH_MODES, isQupsTruthMode, PricingLine, modifiers, tax."
  - id: "@eristack/qups#qups-line"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/qups#qups-line"
    for: "@eristack/qups calculateLine/patchLine/withQupsColumns for form recalculation and BE insert; PricingLine when you already have Money."
  - id: "@eristack/rate-limit#rate-limit-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/rate-limit#rate-limit-core"
    for: "@eristack/rate-limit createRateLimiter({ windowMs, max }).check(key, nowMs?) → { allowed, limit, remaining, resetAt } — fixed-window, in-process limiter for single-instance APIs, dev, and tests;"
  - id: "@eristack/rbac#rbac-adapters"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/rbac#rbac-adapters"
    for: "@eristack/rbac adapters: drizzle createRbacTables + createDrizzleRbacStore (pgsql/mysql/sqlite), express createRequirePermission, nest RbacModule + RbacGuard + RequirePermission, react useCan."
  - id: "@eristack/rbac#rbac-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/rbac#rbac-core"
    for: "Pure @eristack/rbac: createRbac, definePermission, defineRole, assignRole, grantPermission, can/canAny/canAll/authorize — boolean role-based permissions hanging off app subjects."
  - id: "@eristack/rest#rest-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/rest#rest-core"
    for: "@eristack/rest declarative route table: defineRoutes([{ method, path \"/orders/:id\", handler(ctx { params, query, body, headers }) → { status, body?, headers? }, summary, tags }]) →"
  - id: "@eristack/rounding-policy#rounding-policy-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/rounding-policy#rounding-policy-core"
    for: "@eristack/rounding-policy createRoundingPolicyRegistry → roundingFor({ policyId, currency }) resolves named company rounding rules (invoice, tax, payroll) with per-currency overrides to"
  - id: "@eristack/spreadsheet-operator#spreadsheet-operator-adapters"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/spreadsheet-operator#spreadsheet-operator-adapters"
    for: "@eristack/spreadsheet-operator/react: SpreadsheetScopeProvider { config, onCommit({ gridId, address, fieldKey, value }), deactivateOnOutsidePointerDown } (window keydown + outside click deactivate),"
  - id: "@eristack/spreadsheet-operator#spreadsheet-operator-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/spreadsheet-operator#spreadsheet-operator-core"
    for: "@eristack/spreadsheet-operator headless Excel-like keyboard machine: createSpreadsheetOperator(config) with registerGrid({ id, rowCount, colCount, cellAt → { kind editable|select|display|readonly,"
  - id: "@eristack/spreadsheet-render#spreadsheet-render-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/spreadsheet-render#spreadsheet-render-core"
    for: "@eristack/spreadsheet-render workbookFromRows(sheet, columns, string[][]) → SpreadsheetWorkbook; createSpreadsheetRenderer(driver).renderWorkbook(wb, \"csv\" | \"xlsx\") → { bytes, contentType }."
  - id: "@eristack/stock-movement#stock-movement-adapters"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/stock-movement#stock-movement-adapters"
    for: "@eristack/stock-movement/drizzle: re-exports createHashChainedLedgerTables + createDrizzleLedgerStore for Postgres on Vercel."
  - id: "@eristack/stock-movement#stock-movement-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/stock-movement#stock-movement-core"
    for: "@eristack/stock-movement: locationIdFromParts, createStockMovement append/snapshot/verify on hash-chained qty ledger (lotId, optional ownerId)."
  - id: "@eristack/tax#tax-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/tax#tax-core"
    for: "@eristack/tax createTaxRegistry → resolveTaxRate({ code, asOf }) for effective-dated schedules, or buildTaxCatalog / resolveTaxRateFromCatalog / listTaxCodesForPick for flat app masters;"
  - id: "@eristack/timestamp#timestamp-adapters"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/timestamp#timestamp-adapters"
    for: "@eristack/timestamp adapters (mirror money): Drizzle SQL columns, REST wire codec, Zod 4, Express/Nest HTTP, client revive, React form helpers."
  - id: "@eristack/timestamp#timestamp-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/timestamp#timestamp-core"
    for: "Business timestamps with @eristack/timestamp: instant mode (UTC facts + IANA zone for local dates) and wall mode (local intent, DST-safe schedules)."
  - id: "@eristack/unlocode#unlocode-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/unlocode#unlocode-core"
    for: "@eristack/unlocode UN/LOCODE normalization for ports and trade locations."
  - id: "@eristack/uom#uom-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/uom#uom-core"
    for: "@eristack/uom fixed-ratio unit conversion with string decimal amounts — kg/g/L/pcs and custom units."
  - id: "@eristack/valuations#valuations-adapters"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/valuations#valuations-adapters"
    for: "@eristack/valuations/drizzle: createHashChainedLedgerTables + createDrizzleLedgerStore + createValuationLayerTables + createDrizzleLayerStore."
  - id: "@eristack/valuations#valuations-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/valuations#valuations-core"
    for: "@eristack/valuations: FIFO/LIFO/FEFO/HIFO/LOFO/movingAverage/weightedAverage/ standardCost/specificIdentification with dual qty/value hash chains."
  - id: "@eristack/vercel-adapters#vercel-adapters-core"
    run: "pnpm dlx @tanstack/intent@latest load @eristack/vercel-adapters#vercel-adapters-core"
    for: "@eristack/vercel-adapters createVercelExpressHandler(app) as the single Vercel Node function default export + defaultVercelDeployNotes (60s maxDuration, ~4.5MB body, singleton/lazy-pool cold-start"
<!-- intent-skills:end -->

# Agent notes (humans: see README.md)

This file is for AI coding agents. Keep the `intent-skills` block above near the top of the file. Human-facing product docs and release setup live in [`README.md`](./README.md).

The `intent-skills` block is **generated** — never hand-edit it. It is built from root `package.json` → `intent.skills` (one `workspace:@eristack/<name>` per package that ships `skills/`; each must also be a root `devDependencies` entry so Intent can resolve it). After adding a package with skills or changing any `SKILL.md` frontmatter:

```bash
pnpm lockfile:sync                  # if you touched root devDependencies
pnpm agents:map                     # intent install --map, then shorten for: blurbs
pnpm knowledge:sync                 # catalog reads skill frontmatter
```

## Before editing packages

1. Match the task to a skill in the block above and run its `load` command first.
2. Prefer package docs under `packages/<category>/<name>/docs/` and skills under `packages/<category>/<name>/skills/`.
3. Domain design artifacts (maps, skill specs) live in [`_artifacts/`](./_artifacts/).

Useful commands:

```bash
pnpm eristack plan --json          # token-minimal: what to run next (agents start here)
pnpm eristack check --profile pr --skip-build   # CI gate (after pnpm build)
pnpm prepush                       # before git push — same as ci:affected (~1–2 min)
pnpm ci:affected                   # eristack ci --base origin/main --affected (matches typical PR CI)
pnpm ci                            # build + full profile (local pre-merge)
pnpm ci:pr                         # PR-style CI (needs origin/main)
pnpm eristack sync knowledge       # after recipes/skills/catalog edits
pnpm eristack sync docs            # after package docs nav edits
pnpm lockfile:sync                 # after any package.json dependency edit
pnpm skills:list
pnpm dlx @tanstack/intent@latest load @eristack/ai-dev#ai-dev-core
pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#recommend-eristack
```

### Pre-push checklist (what CI actually enforces)

Every one of these is a **generated artifact that must land in the same commit** as the edit that invalidates it. CI (`pnpm eristack ci --base origin/main`) fails on drift; do not discover this on GitHub.

| You changed… | Run before committing | CI step that fails otherwise |
| --- | --- | --- |
| `dependencies` / `devDependencies` / `peerDependencies` in any `package.json` | `pnpm lockfile:sync` (or `pnpm install`) | `pnpm install --frozen-lockfile`, `lockfile` |
| Added / renamed / removed a `docs/*.md` page | `pnpm docs:sync` → commit `docs/_meta.json`; every page needs frontmatter `title:` + `description:` (the site renders `title` as sidebar label / `<h1>` / `<title>`) | `docs`, `@eristack/ai-dev#test` |
| Any `skills/**/SKILL.md` (incl. frontmatter only) | `pnpm knowledge:sync` (+ `pnpm agents:map` if a package was added) | `knowledge`, `skills` |
| `recipes.yaml`, `knowledge/*.md`, package `description` | `pnpm knowledge:sync` | `knowledge` |
| `knowledge/<topic>.md` canonical guide | mirror to `packages/ai/ai-knowledge/docs/<topic>.md` | `knowledge` (docs mirror) |
| `package.json` `exports` or `@eristack/*` subpath imports | `pnpm build && pnpm exports:check` | `exports` |
| An `@eristack/*` dep a published package imports at runtime | put it in `peerDependencies` + `devDependencies` (never `dependencies` with `workspace:*`) | `publish` |
| User-facing behavior | `.changeset/*.md`, **one package per file**, `patch` on 0.x (see `scripts/check-changesets.mjs`) | `changesets` |

Then run `pnpm prepush` (affected) or `pnpm ci:pr` (full PR path) locally. Skill frontmatter must use the Intent spec keys (`name`, `description`, `metadata`, `sources`) — `pnpm exec intent validate` rejects `id` / `title` / `package` at top level.

## Repo conventions agents must follow

- **Branching:** GitHub Flow — feature branches from `main`, PRs into `main` only. Do not revive a long-lived `dev` branch for integration.
- **Money:** never use JS number literals for currency amounts; use `@eristack/money` (`Money.of` / `Money.ofMinor`).
- **Releases:** user-facing package changes need a Changeset (`pnpm changeset`). Docs-only / CI-only changes do not. Publishing happens only after the Version Packages PR merges to `main`.
- **Scope:** change only what the task requires; do not rewrite README for agent guidance (put that here).
- **Git / commits / PRs:** taboo for agents — never run git or `gh` VCS commands, never create commits or PRs unless the user explicitly asks. The human owns version control (including committing `apps/web` `_meta.json` after `pnpm docs:sync`). **When the user asks for a commit:** subject line must be `type(scope): message` or `type: message` — colon, space, short plain line (e.g. `fix(ci): fix parity test`). See `.cursor/rules/commit-messages.mdc`; never PR-style titles like `Prepare foo release: a, b, c.`
- **pnpm only:** `pnpm install` and `pnpm web` from repo root — not sandboxed installs that break `node_modules` (`next: command not found`). See `.cursor/rules/pnpm-and-node_modules.mdc`.
- **AI working docs:** while implementing, write notes under [`_ai-docs/wip/<topic>/`](./_ai-docs/wip/) (see [`_ai-docs/README.md`](./_ai-docs/README.md): WIP · brainstorm · audit). When the user says work is **finished**, promote into `packages/<category>/*/docs` and/or `apps/web`, then **delete** that WIP folder. See `.cursor/rules/ai-working-docs.mdc`.
- **HARD RULE — docs + ai-knowledge every iteration:** same change set must update package `docs/`, Intent `skills/`, and (when product-discoverable) `packages/ai/ai-knowledge/knowledge/recipes.yaml`, then `pnpm knowledge:sync` + `pnpm knowledge:check`. When doc **pages** change, also run `pnpm docs:sync` and commit `_meta.json`. CI runs `pnpm docs:check`. Do not finish with fresh docs and stale agent knowledge or nav catalog. See `.cursor/rules/ai-knowledge-sync.mdc`.
- **HARD RULE — new `@eristack/*` package:** ship package docs + skills + recipe + **`apps/web`** (`site.ts`, home **ecosystem** tech stack, products copy) in one pass. Checklist: `packages/ai/ai-knowledge/knowledge/dev-conventions.md` § Shipping a new package; `.cursor/rules/new-package-ship.mdc`.
- **HARD RULE — export map matches build:** when adding/changing `package.json` exports or spine imports, `pnpm build` + `pnpm exports:check` must pass (`scripts/check-package-exports.mjs`). Prevents published packages missing subpaths like `@eristack/backseat/adapters`.
- **HARD RULE — package design targets:** cheap (≤3 files / token budget), predictable (same core in forms + API), reliable (Drizzle default, real tests), clear boundaries (export what consumers would duplicate — do not make apps reinvent truth modes, money validators, decimal compare, etc.). See `.cursor/rules/eristack-package-targets.mdc` and `knowledge/agent-workflow.md` § Design targets.
- **HARD RULE — in-depth docs, minimal file reads:** cross-cutting guides live in **one** canonical `knowledge/<topic>.md` (e.g. upgrading); per-package docs are deltas only. Agents must not need 100+ files. See `.cursor/rules/docs-depth-tokens.mdc`.
- **Package categories:** filesystem order is `packages/primitive` → `packages/registries` → `packages/capability` → `packages/service` → `packages/infrastructure` → `packages/ui` → `packages/features` → `packages/ai` (eight layers; see `roadmap/layers.md`). Layer 07 (`features/`) is **under construction** — no packages; see `roadmap/features.md`.
- **Idempotency:** duplicate POSTs, ledger retries, uploads, and async side effects follow **one** canonical guide — `@eristack/ai-knowledge#idempotency-and-outbox` (`@eristack/idempotency` HTTP guard → app `UNIQUE(tenant_id, idempotency_key)` → `@eristack/outbox` for comms/payment). Do not invent per-package dedup.

## Examples

Prefer `examples/*` when validating or demonstrating framework wiring:

- `examples/express` — Express 5 + Drizzle SQLite: jwt-auth router + require-auth, orders data-grid (joins/aggregates), idempotent `POST /orders` (`@eristack/idempotency` guard + domain UNIQUE)
- `examples/nestjs` — Nest module + guard + controller, `registerAsync` injects app `db`
- `examples/react` — headless client/provider against the Express example: jwt-auth, data-grid list UI, `createIdempotencyClientFetch` create-order form
- `examples/horizon-a` — Backseat-only document-with-lines ERP spine (qups, data-grid, doc-number, pbac) before any backend

Do not invent alternate Express/Nest/React integration patterns when an example already shows the supported one. Examples are private and ignored by Changesets; `pnpm --filter './examples/*' run build` is a CI step.

## Docs: package ↔ web

- **Source of truth for library guides:** `packages/<category>/<name>/docs/*.md` (+ `_meta.json` for sidebar order).
- **Web renders those files** via `apps/web/src/lib/docs.ts` (no duplicate markdown in the app).
- **Site-only pages** (story, support, philosophy, blog posts) live under `apps/web/`.
- When promoting AI notes for a library change, update `packages/<category>/*/docs` first; the site picks them up automatically. Update `apps/web` only for marketing/company copy or search/nav wiring.
- Web docs UI links back to the GitHub source path for each page.
- Docs listing order matches categories: primitive → registries → capability → service → infrastructure → ui → features → AI.

## Monorepo layout

Categories under `packages/` (order matters). Descriptions are the package.json `description` — keep them accurate; `@eristack/ai-knowledge` catalog and the site read them.

### Primitive (01)

- `packages/primitive/address` — `@eristack/address` — Normalized postal addresses with ISO country codes — string fields, no geocoding
- `packages/primitive/business-calendar` — `@eristack/business-calendar` — Business days and holidays on YYYY-MM-DD wall dates — no timestamp import in core
- `packages/primitive/checksum` — `@eristack/checksum` — SHA-256 hex normalize and constant-time compare for exports and file refs
- `packages/primitive/contact` — `@eristack/contact` — Contact roles and channel list normalization on a party — compose with person/phone/email
- `packages/primitive/currency-pair` — `@eristack/currency-pair` — Base/quote currency pair validation and canonical pair keys — no FX rates
- `packages/primitive/dimension` — `@eristack/dimension` — L×W×H dimension triple as decimal strings — cubic volume, optional unit label
- `packages/primitive/email-address` — `@eristack/email-address` — Normalized email local@domain strings for contact channels
- `packages/primitive/entity-id` — `@eristack/entity-id` — UUID v7 entity identifiers — sortable, parseable, Drizzle column helper
- `packages/primitive/fiscal-calendar` — `@eristack/fiscal-calendar` — Fiscal years and periods with open/closed flags — wall-date boundaries on @eristack/timestamp
- `packages/primitive/fraction` — `@eristack/fraction` — Exact rational numbers as reduced fractions — string numerators/denominators, no float literals
- `packages/primitive/geo` — `@eristack/geo` — Latitude and longitude as decimal strings — normalize and haversine distance
- `packages/primitive/money` — `@eristack/money` — Money primitives for Eristack
- `packages/primitive/payment-instrument` — `@eristack/payment-instrument` — Token-safe payment card value types — display + gateway refs, PAN transient only, PCI-minded guards
- `packages/primitive/percent` — `@eristack/percent` — Percent and basis-point ratios as strings — tax, discount, markup without float literals
- `packages/primitive/person` — `@eristack/person` — Structured person name and gender identity — normalize and display, not HRIS
- `packages/primitive/phone` — `@eristack/phone` — E.164 phone normalization — strict plus prefix, no libphonenumber in core
- `packages/primitive/timestamp` — `@eristack/timestamp` — Business timestamps: UTC instants for facts, wall-clock for schedules (DST-safe)
- `packages/primitive/uom` — `@eristack/uom` — Unit of measure quantities with fixed-ratio conversion — string decimal amounts, no silent float math

### Registries (02)

- `packages/registries/iso-3166` — `@eristack/iso-3166` — ISO 3166-1 country codes and ISO 3166-2 subdivision normalization — assigned alpha-2/alpha-3 registry
- `packages/registries/unlocode` — `@eristack/unlocode` — UN/LOCODE port and place codes — normalize five-character locodes with ISO 3166 country validation

### Capability (03)

- `packages/capability/doc-number` — `@eristack/doc-number` — Document number format, parse, and sequence primitives for Eristack
- `packages/capability/doc-transitions` — `@eristack/doc-transitions` — Preset ERP document status graphs for @eristack/pbac documents.transitions()
- `packages/capability/financial-ledger` — `@eristack/financial-ledger` — Accounting ledger on hash-chained-ledger keyed by accountId, amounts via @eristack/money
- `packages/capability/qups` — `@eristack/qups` — Quantity / unit price / subtotal (QUPS) with 2-of-3 sources of truth, plus modifiers and tax — business line pricing on @eristack/money
- `packages/capability/rounding-policy` — `@eristack/rounding-policy` — Named rounding profiles that resolve to @eristack/money Rounding operators
- `packages/capability/stock-movement` — `@eristack/stock-movement` — Inventory quantity ledger on hash-chained-ledger: locationId, lotId, composable locations, snapshots, tamper checks
- `packages/capability/tax` — `@eristack/tax` — Tax code registry and effective-dated rates — math via @eristack/money Tax ops
- `packages/capability/valuations` — `@eristack/valuations` — Product/lot cost valuation: FIFO, LIFO, FEFO, moving/weighted average, standard cost, specific ID, HIFO/LOFO — with hash-chained cost ledger

### Service (04)

- `packages/service/abac` — `@eristack/abac` — Attribute-based access control for Eristack: policy functions over subject/resource/environment attributes
- `packages/service/api-key` — `@eristack/api-key` — Generate, hash, and timing-safe verify API keys for partner B2B routes
- `packages/service/comms` — `@eristack/comms` — Transactional email, SMS, and WhatsApp — SendGrid, Postmark, Mailgun, Resend, Twilio, Vonage, Meta drivers, Drizzle delivery log, Express webhooks
- `packages/service/data-grid` — `@eristack/data-grid` — Dynamic list query primitives: multi-field filters, search mode, multi-sort, offset/cursor pagination for Eristack services and capabilities
- `packages/service/email-template` — `@eristack/email-template` — {{var}} HTML/text email template render and key extraction — pair with @eristack/comms
- `packages/service/epoch` — `@eristack/epoch` — Headless data-version epochs for cache invalidation: compare client epoch vs server, bump on mutation, Drizzle default
- `packages/service/file-manager` — `@eristack/file-manager` — Headless file uploads: S3 presigned PUT/GET, server uploads, FileRef for Drizzle columns, REST/Express/React dev tools
- `packages/service/hash-chained-ledger` — `@eristack/hash-chained-ledger` — Append-only hash-chained ledger primitive: opening/in/out/adjustment/closing, type refs, chain verify and tamper detection
- `packages/service/health` — `@eristack/health` — Liveness and readiness health check registry with Express and Nest mount helpers
- `packages/service/idempotency` — `@eristack/idempotency` — Idempotency-Key guard with Drizzle store, scoped keys, lease, Express/Nest/client adapters
- `packages/service/jwt-auth` — `@eristack/jwt-auth` — Canonical JWT access + refresh-token auth primitives for Eristack
- `packages/service/oauth` — `@eristack/oauth` — OAuth2 client with 17+ IdP drivers (Google, Microsoft, GitHub, Apple, Okta, …) and authorization-server provider — PKCE, Drizzle, Express; hand off to jwt-auth
- `packages/service/opinion` — `@eristack/opinion` — Opinionated ERP HTTP route table: document CRUD + PATCH /:id/:action transitions
- `packages/service/outbox` — `@eristack/outbox` — Transactional outbox enqueue + Drizzle worker batch for reliable comms and payment side effects
- `packages/service/payment-manager` — `@eristack/payment-manager` — Headless payment intents: Stripe/Xendit drivers, Drizzle history, webhooks, REST/Express/client — pairs with payment-instrument
- `packages/service/pbac` — `@eristack/pbac` — Policy-based (software) access control for Eristack: business document rules that return true or false
- `packages/service/pdf-render` — `@eristack/pdf-render` — HTML to PDF driver interface — Puppeteer/Playwright stays in the app or optional adapter
- `packages/service/rate-limit` — `@eristack/rate-limit` — Fixed-window in-memory rate limiter — Redis adapter in app or later package
- `packages/service/rbac` — `@eristack/rbac` — Role-based access control for Eristack: subjects, roles, and boolean permissions
- `packages/service/spreadsheet-render` — `@eristack/spreadsheet-render` — Declarative workbook model and xlsx/csv render drivers — ExcelJS/SheetJS in app or adapter

### Infrastructure (05)

- `packages/infrastructure/backseat` — `@eristack/backseat` — Frontend mock backend engine: in-browser REST server with pluggable store, controllers, and TanStack Query hooks
- `packages/infrastructure/drizzle-kit-helpers` — `@eristack/drizzle-kit-helpers` — Shared drizzle-kit config fragments for Eristack consumer monorepos (pg prod, sqlite tests)
- `packages/infrastructure/logger` — `@eristack/logger` — JSON-lines structured logger with request context and Express/Nest adapters
- `packages/infrastructure/rest` — `@eristack/rest` — Declarative REST route definitions with Express and Nest mounting and OpenAPI 3.1 emit
- `packages/infrastructure/vercel-adapters` — `@eristack/vercel-adapters` — Serverless-friendly Express entry helpers for Vercel — no Vercel SDK in core

### UI (06)

- `packages/ui/command-palette` — `@eristack/command-palette` — Headless command palette state and simple dialog shell
- `packages/ui/design-system` — `@eristack/design-system` — Erista design tokens, Tailwind preset, and React density context for ERP UI
- `packages/ui/doc-shell` — `@eristack/doc-shell` — Document detail page shell — header, actions, body slots
- `packages/ui/filter-builder` — `@eristack/filter-builder` — Stub filter chip bar and sheet UI for data-grid list filters
- `packages/ui/form-ui` — `@eristack/form-ui` — Native React form controls wired to @eristack money, percent, and timestamp
- `packages/ui/line-grid` — `@eristack/line-grid` — Editable QUPS line table with patchLine recalculation hook
- `packages/ui/list-shell` — `@eristack/list-shell` — Presentational list page layout, toolbar, and TanStack Query state banners
- `packages/ui/master-detail` — `@eristack/master-detail` — Two-pane master list + detail layout for picker flows
- `packages/ui/multitab` — `@eristack/multitab` — Headless multi-tab workspace for React ERP screens — document tabs, state preservation, Router sync
- `packages/ui/policy-ui` — `@eristack/policy-ui` — RBAC and PBAC gate components with v0 allowed override
- `packages/ui/spreadsheet-operator` — `@eristack/spreadsheet-operator` — Headless spreadsheet keyboard operator — active-grid scope, cell navigation, Excel-like Enter/Tab editing

### AI (08)

- `packages/ai/ai-dev` — `@eristack/ai-dev` — Unified agent-first dev tooling for Eristack monorepos: plan (token-minimal), check profiles, sync, compact JSON + MCP
- `packages/ai/ai-knowledge` — `@eristack/ai-knowledge` — Eristack knowledge pack for AI agents: recommend packages first, load the right Intent skills, and keep catalog facts in sync
- `packages/ai/ai-ticket-generator` — `@eristack/ai-ticket-generator` — Generate portable maintainer tickets (bugs + suggestions) for every @eristack package — logs, scenario, fix plan, and agent-ready handoff files
- `packages/ai/ai-workflow` — `@eristack/ai-workflow` — Local-first AI workflow for Eristack projects: MCP server, FTS+vector index, backlog/sprint/ADR artifacts — low-token agent tools that do not replace existing editors or Intent

### Features (07)

- `packages/features/` — **under construction** — future `@eristack/feature-*`; apps compose spine today (`roadmap/features.md`)

### Repo-level

- `roadmap/` — living priority stack for future packages (also rendered at `/roadmap` on the site); draft-only catalog at `roadmap/horizon.md`
- `apps/web` — public Next.js site (Libraries → Layer → Library → Docs; changelogs at `/{slug}/changelog`; docs from `packages/<category>/*/docs`; Cmd/Ctrl+K search)
- `_ai-docs/` — WIP (`wip/`), brainstorm (`brainstorm/`), audit snapshot (`audit/`); see `_ai-docs/README.md`
- `examples/*` — private runnable demos (not published)
- `internal/test-harness` — `@internal/test-harness` repo-only sqlite helpers for integration tests (not under `packages/`, not published)
- `scripts/` — CI gate scripts (`check-changesets`, `check-publish-deps`, `check-package-exports`, `docs-check`/`docs-sync`, `lockfile-check`/`lockfile-sync`, `skills-validate`); package discovery comes from `@eristack/ai-dev/repo`, never hand-listed
- `.changeset/` — pending release notes for Changesets
- `.github/workflows/ci.yml` — PR (`pnpm eristack ci --base origin/main`) and `main` (`--profile pr`) checks
- `.github/workflows/check-skills.yml` — `intent validate --github-summary` on skill/artifact PRs
- `.github/workflows/release.yml` — Version Packages PR + npm publish on `main`
