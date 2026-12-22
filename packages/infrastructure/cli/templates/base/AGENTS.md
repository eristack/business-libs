# {{project.name}}

Generated Eristack ERP. Load the skills for the packages this app installed before editing.

```bash
pnpm exec intent load @eristack/ai-knowledge#architecture-recommend
pnpm exec intent load @eristack/ai-knowledge#stack-defaults
pnpm exec intent load @eristack/ai-knowledge#app-wiring
pnpm exec intent load @eristack/ai-knowledge#document-lines-erp
pnpm exec intent load @eristack/ai-knowledge#package-relationships
pnpm exec intent load @eristack/ai-knowledge#dev-conventions
pnpm exec intent load @eristack/ai-knowledge#schema-first-tables
pnpm exec intent load @eristack/ai-knowledge#http-errors
pnpm exec intent load @eristack/ai-knowledge#optimistic-document-version
pnpm exec intent load @eristack/ai-knowledge#idempotency-and-outbox
pnpm exec intent load @eristack/ai-knowledge#party-and-platform-compose
pnpm exec intent load @eristack/primitives#money-amounts
pnpm exec intent load @eristack/primitives#money-ledger
pnpm exec intent load @eristack/primitives#currency-pair-core
pnpm exec intent load @eristack/business#rounding-policy-core
pnpm exec intent load @eristack/primitives#timestamp-core
pnpm exec intent load @eristack/primitives#fiscal-calendar-core
pnpm exec intent load @eristack/primitives#business-calendar-core
pnpm exec intent load @eristack/primitives#entity-id-core
pnpm exec intent load @eristack/schema#schema-core
pnpm exec intent load @eristack/schema#schema-cli
pnpm exec intent load @eristack/business#qups-core
pnpm exec intent load @eristack/business#qups-line
pnpm exec intent load @eristack/business#tax-core
pnpm exec intent load @eristack/business#doc-number-core
pnpm exec intent load @eristack/business#doc-transitions-core
pnpm exec intent load @eristack/access#pbac-core
pnpm exec intent load @eristack/access#jwt-auth-core
pnpm exec intent load @eristack/access#rbac-core
pnpm exec intent load @eristack/runtime#idempotency-core
pnpm exec intent load @eristack/runtime#outbox-core
pnpm exec intent load @eristack/runtime#data-grid-core
pnpm exec intent load @eristack/runtime#epoch-core
pnpm exec intent load @eristack/primitives#address-core
pnpm exec intent load @eristack/primitives#phone-core
pnpm exec intent load @eristack/primitives#email-address-core
pnpm exec intent load @eristack/primitives#contact-core
pnpm exec intent load @eristack/iso-3166#iso-3166-core
pnpm exec intent load @eristack/primitives#uom-core
pnpm exec intent load @eristack/runtime#logger-core
pnpm exec intent load @eristack/runtime#health-core
pnpm exec intent load @eristack/runtime#rate-limit-core
```

<!-- @eristack:skills -->

Money and QUPS fields stay decimal strings. App-supplied ids are `text`; library-generated ids are UUID v7.
