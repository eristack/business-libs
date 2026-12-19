# W1 inventory
Date: 2026-12-19  Commit: 9cb8376

All table cells are **FACT** from the sources in [Provenance](#provenance). Optional peers suffixed with `*`.

| package | layer | repo ver | npm ver | subpaths | peers (opt*) | deps | src KB | dist KB |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| @eristack/abac | service | 0.2.4 | 0.2.4 | ./express,./nest,./react,./backseat,./backseat/store,./testing | @nestjs/common*,@nestjs/core*,express*,react*,@eristack/backseat* | - | 68 | 356 |
| @eristack/address | primitive | 0.1.1 | 0.1.2 | ./zod | zod* | - | 20 | 76 |
| @eristack/ai-knowledge | ai | 0.1.27 | 0.1.28 | - | - | - | 184 | 872 |
| @eristack/ai-ticket-generator | ai | 0.1.2 | 0.1.3 | - | - | yaml | 68 | 352 |
| @eristack/api-key | service | 0.1.0 | 0.1.0 | - | - | - | 12 | 40 |
| @eristack/backseat | infrastructure | 0.1.11 | 0.1.11 | ./store,./react,./seeds,./adapters,./testing,./drizzle,./workshop,./express,./nest,./ports,./client | @eristack/entity-id,@eristack/abac*,@eristack/epoch*,@eristack/pbac*,@eristack/rbac*,@eristack/timestamp*,@nestjs/common*,drizzle-orm*,express*,zod*,@eristack/data-grid*,@eristack/doc-transitions*,@eristack/jwt-auth*,@eristack/qups*,@tanstack/react-query*,react* | - | 232 | 1308 |
| @eristack/business-calendar | primitive | 0.1.0 | 0.1.0 | ./zod | zod* | - | 32 | 112 |
| @eristack/checksum | primitive | 0.1.0 | 0.1.0 | - | - | - | 16 | 48 |
| @eristack/command-palette | ui | 0.1.0 | 0.1.0 | - | react | - | 12 | 40 |
| @eristack/comms | service | 0.1.3 | 0.1.3 | ./sendgrid,./postmark,./mailgun,./resend,./twilio,./vonage,./meta-whatsapp,./drizzle,./rest,./express,./nest,./testing,./zod | @eristack/entity-id,drizzle-orm*,express*,zod* | - | 152 | 768 |
| @eristack/contact | primitive | 0.1.0 | 0.1.0 | - | - | - | 16 | 56 |
| @eristack/currency-pair | primitive | 0.1.0 | 0.1.0 | ./zod | @eristack/money,zod* | - | 28 | 96 |
| @eristack/data-grid | service | 0.2.6 | 0.2.7 | ./drizzle,./rest,./express,./nest,./client,./react,./backseat,./backseat/store,./testing,./zod | @eristack/money,@eristack/timestamp*,@nestjs/common*,@nestjs/core*,@tanstack/react-form*,@tanstack/react-query*,drizzle-orm*,express*,react*,@eristack/backseat*,zod* | - | 164 | 1488 |
| @eristack/design-system | ui | 0.1.1 | 0.1.1 | ./react,./tokens.css | react*,tailwindcss* | - | 20 | 64 |
| @eristack/dimension | primitive | 0.1.0 | 0.1.0 | ./zod | zod* | decimal.js | 28 | 96 |
| @eristack/doc-number | capability | 0.3.6 | 0.3.6 | ./drizzle,./rest,./express,./nest,./client,./react,./backseat,./backseat/store,./testing,./zod | @eristack/entity-id,@eristack/data-grid,@eristack/timestamp,@nestjs/common*,@nestjs/core*,@tanstack/react-form*,@tanstack/react-query*,drizzle-orm*,express*,react*,@eristack/backseat*,zod* | - | 204 | 1120 |
| @eristack/doc-shell | ui | 0.1.1 | 0.1.1 | - | @eristack/design-system,@eristack/multitab*,react | - | 20 | 68 |
| @eristack/doc-transitions | capability | 0.1.1 | 0.1.1 | - | @eristack/pbac | - | 16 | 60 |
| @eristack/drizzle | infrastructure | 0.1.1 | 0.1.1 | ./schema | @eristack/backseat*,@eristack/doc-number,@eristack/entity-id,@eristack/epoch,@eristack/jwt-auth,@eristack/rbac,better-sqlite3*,drizzle-orm,pg* | - | 36 | 168 |
| @eristack/drizzle-kit-helpers | infrastructure | 0.1.1 | 0.1.1 | - | - | - | 12 | 40 |
| @eristack/email-address | primitive | 0.1.0 | 0.1.0 | ./zod | zod* | - | 20 | 80 |
| @eristack/email-template | service | 0.1.0 | 0.1.0 | - | - | - | 12 | 40 |
| @eristack/entity-id | primitive | 0.1.0 | 0.1.0 | ./drizzle,./zod | drizzle-orm*,zod* | - | 44 | 188 |
| @eristack/epoch | service | 0.1.5 | 0.1.5 | ./drizzle,./rest,./express,./nest,./client,./react,./backseat,./backseat/store,./testing,./zod,./logger | @eristack/backseat*,@nestjs/common*,@nestjs/core*,@tanstack/react-query*,drizzle-orm*,express*,react*,zod* | - | 112 | 568 |
| @eristack/feedback | ui | 0.1.1 | 0.1.1 | ./react | react | - | 24 | 124 |
| @eristack/file-manager | service | 0.1.3 | 0.1.3 | ./s3,./drizzle,./rest,./express,./nest,./client,./react,./zod,./testing,./backseat,./backseat/store | @eristack/entity-id,@eristack/backseat*,@aws-sdk/client-s3*,@aws-sdk/s3-request-presigner*,@nestjs/common*,@nestjs/core*,@tanstack/react-query*,drizzle-orm*,express*,react*,zod* | - | 156 | 960 |
| @eristack/filter-builder | ui | 0.1.0 | 0.1.0 | - | @eristack/data-grid,@eristack/form-ui,react | - | 12 | 40 |
| @eristack/financial-ledger | capability | 0.2.6 | 0.2.6 | ./drizzle,./backseat,./backseat/store,./testing | @eristack/hash-chained-ledger,@eristack/money,drizzle-orm*,@eristack/backseat* | - | 52 | 244 |
| @eristack/fiscal-calendar | primitive | 0.1.2 | 0.1.2 | ./zod | @eristack/timestamp,zod* | - | 24 | 92 |
| @eristack/form-ui | ui | 0.1.1 | 0.1.1 | - | @eristack/design-system,@eristack/money,@eristack/percent,@eristack/timestamp,react | - | 24 | 88 |
| @eristack/fraction | primitive | 0.1.0 | 0.1.0 | ./zod | zod* | decimal.js | 32 | 148 |
| @eristack/geo | primitive | 0.1.0 | 0.1.0 | ./zod | zod* | decimal.js | 28 | 104 |
| @eristack/hash-chained-ledger | service | 0.1.5 | 0.1.5 | ./drizzle,./backseat,./backseat/store,./testing | @eristack/entity-id,drizzle-orm*,@eristack/backseat* | decimal.js | 100 | 556 |
| @eristack/health | service | 0.1.0 | 0.1.0 | ./express,./nest | @nestjs/common*,express* | - | 24 | 104 |
| @eristack/id-wilayah | registries | 0.1.0 | 0.1.0 | ./zod,./bundled | zod* | - | 7012 | 1012 |
| @eristack/idempotency | service | 0.1.1 | 0.1.1 | ./drizzle,./express,./nest,./client,./zod,./testing | @nestjs/common*,drizzle-orm*,express*,rxjs*,zod* | - | 68 | 340 |
| @eristack/iso-3166 | registries | 0.1.0 | 0.1.0 | ./zod | zod* | - | 40 | 192 |
| @eristack/jwt-auth | service | 0.4.7 | 0.4.7 | ./drizzle,./rest,./express,./nest,./client,./react,./backseat,./backseat/store,./testing,./zod | @eristack/entity-id,@eristack/data-grid,@nestjs/common*,@nestjs/core*,@tanstack/react-form*,@tanstack/react-query*,drizzle-orm*,express*,react*,@eristack/backseat*,zod | @noble/hashes,jose | 244 | 1256 |
| @eristack/line-grid | ui | 0.1.0 | 0.1.0 | - | @eristack/form-ui,@eristack/money,@eristack/qups,react | - | 12 | 40 |
| @eristack/list-shell | ui | 0.1.0 | 0.1.0 | - | @eristack/data-grid,@eristack/design-system,@tanstack/react-query,react | - | 16 | 48 |
| @eristack/local-monorepo-versioning | infrastructure | 0.1.1 | 0.1.1 | ./node | - | - | 48 | 256 |
| @eristack/logger | infrastructure | 0.1.1 | 0.1.1 | ./express,./nest | @nestjs/common*,express*,rxjs* | - | 24 | 144 |
| @eristack/master-detail | ui | 0.1.1 | 0.1.1 | - | @eristack/list-shell,react | - | 12 | 40 |
| @eristack/money | primitive | 0.3.6 | 0.3.7 | ./drizzle,./rest,./zod,./express,./nest,./client,./react,./react/fields | @nestjs/common*,@tanstack/react-form*,drizzle-orm*,express*,react*,zod* | decimal.js | 260 | 2036 |
| @eristack/multitab | ui | 0.2.4 | 0.2.4 | ./react,./react/tanstack | @tanstack/react-router*,react* | - | 92 | 480 |
| @eristack/oauth | service | 0.1.1 | 0.1.1 | ./client,./provider,./drizzle,./rest,./express,./nest,./testing,./zod | drizzle-orm*,express*,zod* | - | 212 | 984 |
| @eristack/opinion | service | 0.1.1 | 0.1.1 | ./express,./openapi,./nest | @eristack/pbac,@eristack/rest,express*,@nestjs/common* | - | 20 | 144 |
| @eristack/outbox | service | 0.1.1 | 0.1.1 | ./drizzle | @eristack/entity-id,drizzle-orm* | - | 36 | 172 |
| @eristack/payment-instrument | primitive | 0.1.0 | 0.1.0 | ./zod,./express | express*,zod* | - | 56 | 208 |
| @eristack/payment-manager | service | 0.1.2 | 0.1.2 | ./stripe,./xendit,./drizzle,./rest,./express,./nest,./client,./react,./zod,./testing,./backseat | @eristack/entity-id,@eristack/money,@eristack/backseat*,@nestjs/common*,@nestjs/core*,@tanstack/react-query*,drizzle-orm*,express*,react*,stripe*,zod* | - | 152 | 852 |
| @eristack/pbac | service | 0.2.3 | 0.2.3 | ./express,./nest,./react,./backseat,./backseat/store,./testing | @nestjs/common*,@nestjs/core*,express*,react*,@eristack/backseat* | - | 60 | 324 |
| @eristack/pdf-render | service | 0.1.0 | 0.1.0 | - | - | - | 16 | 48 |
| @eristack/percent | primitive | 0.1.2 | 0.1.3 | ./zod,./react | react*,zod* | decimal.js | 28 | 132 |
| @eristack/person | primitive | 0.1.0 | 0.1.0 | ./zod | zod* | - | 28 | 108 |
| @eristack/phone | primitive | 0.1.0 | 0.1.0 | ./zod | zod* | - | 20 | 80 |
| @eristack/policy-ui | ui | 0.1.0 | 0.1.0 | - | @eristack/pbac*,@eristack/rbac*,react* | - | 12 | 40 |
| @eristack/qups | capability | 0.3.5 | 0.3.6 | ./drizzle,./backseat,./backseat/store,./testing | @eristack/entity-id,@eristack/money,drizzle-orm*,@eristack/backseat* | decimal.js | 188 | 1296 |
| @eristack/rate-limit | service | 0.1.0 | 0.1.0 | - | - | - | 12 | 40 |
| @eristack/rbac | service | 0.2.4 | 0.2.4 | ./drizzle,./express,./nest,./react,./backseat,./backseat/store,./testing | @nestjs/common*,@nestjs/core*,drizzle-orm*,express*,react*,@eristack/backseat* | - | 92 | 468 |
| @eristack/rest | infrastructure | 0.1.3 | 0.1.3 | ./express,./nest | @nestjs/common*,express* | - | 32 | 128 |
| @eristack/rounding-policy | capability | 0.1.0 | 0.1.0 | - | @eristack/money | - | 16 | 48 |
| @eristack/spreadsheet-operator | ui | 0.1.1 | 0.1.1 | ./react | react* | - | 56 | 304 |
| @eristack/spreadsheet-render | service | 0.1.0 | 0.1.0 | - | - | - | 20 | 56 |
| @eristack/stock-movement | capability | 0.1.4 | 0.1.4 | ./drizzle,./backseat,./backseat/store,./testing | @eristack/hash-chained-ledger,drizzle-orm*,@eristack/backseat* | - | 44 | 212 |
| @eristack/tax | capability | 0.1.1 | 0.1.1 | - | @eristack/money | - | 20 | 76 |
| @eristack/timestamp | primitive | 0.1.5 | 0.1.6 | ./drizzle,./rest,./zod,./express,./nest,./client,./react,./react/fields | @nestjs/common*,@tanstack/react-form*,drizzle-orm*,express*,react*,zod* | @js-temporal/polyfill | 172 | 828 |
| @eristack/unlocode | registries | 0.1.0 | 0.1.0 | ./zod | @eristack/iso-3166,zod* | - | 28 | 108 |
| @eristack/uom | primitive | 0.1.1 | 0.1.1 | ./zod | zod* | decimal.js | 32 | 108 |
| @eristack/valuations | capability | 0.2.5 | 0.2.5 | ./drizzle,./backseat,./backseat/store,./testing | @eristack/entity-id,@eristack/hash-chained-ledger,@eristack/money,drizzle-orm*,@eristack/backseat* | decimal.js | 68 | 352 |
| @eristack/vercel-adapters | infrastructure | 0.1.0 | 0.1.0 | - | express* | - | 12 | 40 |

## Totals

- **Package table rows:** 70 — **FACT:** matches non-private count of `packages/*/*/package.json` (enumeration via `packages/<layer>/<name>/package.json`, none with `"private": true`).
- **package count:** 70 — **FACT:** same as above.
- **layer `ai`:** 2 — **FACT:** counted from `layer` column in table.
- **layer `capability`:** 8 — **FACT:** counted from `layer` column in table.
- **layer `infrastructure`:** 7 — **FACT:** counted from `layer` column in table.
- **layer `primitive`:** 18 — **FACT:** counted from `layer` column in table.
- **layer `registries`:** 3 — **FACT:** counted from `layer` column in table.
- **layer `service`:** 20 — **FACT:** counted from `layer` column in table.
- **layer `ui`:** 12 — **FACT:** counted from `layer` column in table.
- **react peer:** 25 — **FACT:** `peerDependencies` contains `react` in each package's `package.json`.
- **drizzle-orm peer:** 21 — **FACT:** `peerDependencies` contains `drizzle-orm`.
- **express or @nestjs/common peer:** 21 — **FACT:** `peerDependencies` contains `express` and/or `@nestjs/common`.
- **@eristack/* peer:** 32 — **FACT:** at least one `peerDependencies` key starts with `@eristack/`.

## Provenance

- **FACT** Enumeration: every `packages/<layer>/<name>/package.json`; excluded none (`private: true` not present).
- **FACT** `name`, `version`, `exports` subpaths, `peerDependencies`, `peerDependenciesMeta`, `dependencies`: read from each package `package.json`.
- **FACT** `src KB` / `dist KB`: `du -sk <pkgdir>/src` and `du -sk <pkgdir>/dist` (or `n/a` if directory missing).
- **FACT** `npm ver`: `npm view <name> version` (network); `not on npm` only on registry 404 (none in this run).
- **FACT** `Commit`: `git rev-parse --short HEAD`.

## Blockers

(none)

## git status --short

```
 M planning/reorg/directive.md
?? planning/reorg/stage-0/out-W1-inventory.md
?? planning/reorg/stage-0/out-W2-import-graph.md
?? planning/reorg/stage-0/out-W3-backseat-cycle.md
?? planning/reorg/stage-0/out-W4-release-effort.md
```
