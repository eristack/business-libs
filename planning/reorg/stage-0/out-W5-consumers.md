# W5 consumers

Date: 2026-12-19 / business-libs commit: 688b1c0 / consumer git commit: 6a50c0b

## Consumer git status (before)

```
 M .eristack/knowledge/eristack-adoption-2026-09-27.md
 M .eristack/tickets/20261014-203500-suggestion-consumer-platform-seams-tiga-sekawan.md
?? .eristack/tickets/20261219-082200-suggestion-eristack-consumer-audit-revamp-tiga-sekawan.md
```

**FACT** (`git -C /Users/michaellam/Desktop/CVentures/tiga-sekawan-erp status --short` at start of work order.)

## Tiga Sekawan — declared dependencies (table)

| Workspace `package.json` | Kind | Package | Range |
| --- | --- | --- | --- |
| `apps/api/package.json` | dependencies | `@eristack/abac` | `^0.2.4` |
| `apps/api/package.json` | dependencies | `@eristack/address` | `^0.1.1` |
| `apps/api/package.json` | dependencies | `@eristack/backseat` | `^0.1.10` |
| `apps/api/package.json` | dependencies | `@eristack/contact` | `^0.1.0` |
| `apps/api/package.json` | dependencies | `@eristack/data-grid` | `^0.2.6` |
| `apps/api/package.json` | dependencies | `@eristack/doc-number` | `^0.3.5` |
| `apps/api/package.json` | dependencies | `@eristack/email-address` | `^0.1.0` |
| `apps/api/package.json` | dependencies | `@eristack/epoch` | `^0.1.4` |
| `apps/api/package.json` | dependencies | `@eristack/form-ui` | `^0.1.1` |
| `apps/api/package.json` | dependencies | `@eristack/health` | `^0.1.0` |
| `apps/api/package.json` | dependencies | `@eristack/idempotency` | `^0.1.1` |
| `apps/api/package.json` | dependencies | `@eristack/jwt-auth` | `^0.4.6` |
| `apps/api/package.json` | dependencies | `@eristack/money` | `^0.3.6` |
| `apps/api/package.json` | dependencies | `@eristack/pbac` | `^0.2.3` |
| `apps/api/package.json` | dependencies | `@eristack/person` | `^0.1.0` |
| `apps/api/package.json` | dependencies | `@eristack/phone` | `^0.1.0` |
| `apps/api/package.json` | dependencies | `@eristack/qups` | `^0.3.4` |
| `apps/api/package.json` | dependencies | `@eristack/rate-limit` | `^0.1.0` |
| `apps/api/package.json` | dependencies | `@eristack/rbac` | `^0.2.3` |
| `apps/api/package.json` | dependencies | `@eristack/rest` | `^0.1.3` |
| `apps/api/package.json` | dependencies | `@eristack/tax` | `^0.1.1` |
| `apps/api/package.json` | dependencies | `@eristack/timestamp` | `^0.1.5` |
| `apps/web/package.json` | dependencies | `@eristack/abac` | `^0.2.4` |
| `apps/web/package.json` | dependencies | `@eristack/address` | `^0.1.1` |
| `apps/web/package.json` | dependencies | `@eristack/backseat` | `^0.1.10` |
| `apps/web/package.json` | dependencies | `@eristack/contact` | `^0.1.0` |
| `apps/web/package.json` | dependencies | `@eristack/data-grid` | `^0.2.6` |
| `apps/web/package.json` | dependencies | `@eristack/doc-number` | `^0.3.5` |
| `apps/web/package.json` | dependencies | `@eristack/doc-shell` | `^0.1.1` |
| `apps/web/package.json` | dependencies | `@eristack/email-address` | `^0.1.0` |
| `apps/web/package.json` | dependencies | `@eristack/epoch` | `^0.1.4` |
| `apps/web/package.json` | dependencies | `@eristack/feedback` | `^0.1.1` |
| `apps/web/package.json` | dependencies | `@eristack/file-manager` | `^0.1.3` |
| `apps/web/package.json` | dependencies | `@eristack/form-ui` | `^0.1.1` |
| `apps/web/package.json` | dependencies | `@eristack/idempotency` | `^0.1.1` |
| `apps/web/package.json` | dependencies | `@eristack/jwt-auth` | `^0.4.6` |
| `apps/web/package.json` | dependencies | `@eristack/line-grid` | `^0.1.0` |
| `apps/web/package.json` | dependencies | `@eristack/list-shell` | `^0.1.0` |
| `apps/web/package.json` | dependencies | `@eristack/master-detail` | `^0.1.1` |
| `apps/web/package.json` | dependencies | `@eristack/money` | `^0.3.6` |
| `apps/web/package.json` | dependencies | `@eristack/multitab` | `^0.2.3` |
| `apps/web/package.json` | dependencies | `@eristack/pbac` | `^0.2.3` |
| `apps/web/package.json` | dependencies | `@eristack/person` | `^0.1.0` |
| `apps/web/package.json` | dependencies | `@eristack/phone` | `^0.1.0` |
| `apps/web/package.json` | dependencies | `@eristack/qups` | `^0.3.4` |
| `apps/web/package.json` | dependencies | `@eristack/rbac` | `^0.2.3` |
| `apps/web/package.json` | dependencies | `@eristack/rest` | `^0.1.3` |
| `apps/web/package.json` | dependencies | `@eristack/spreadsheet-operator` | `^0.1.1` |
| `apps/web/package.json` | dependencies | `@eristack/spreadsheet-render` | `^0.1.0` |
| `apps/web/package.json` | dependencies | `@eristack/tax` | `^0.1.1` |
| `apps/web/package.json` | dependencies | `@eristack/timestamp` | `^0.1.5` |
| `package.json` | devDependencies | `@eristack/abac` | `^0.2.4` |
| `package.json` | devDependencies | `@eristack/ai-knowledge` | `^0.1.26` |
| `package.json` | devDependencies | `@eristack/ai-ticket-generator` | `^0.1.2` |
| `package.json` | devDependencies | `@eristack/ai-workflow` | `^0.1.2` |
| `package.json` | devDependencies | `@eristack/backseat` | `^0.1.10` |
| `package.json` | devDependencies | `@eristack/data-grid` | `^0.2.6` |
| `package.json` | devDependencies | `@eristack/doc-number` | `^0.3.5` |
| `package.json` | devDependencies | `@eristack/drizzle` | `^0.1.1` |
| `package.json` | devDependencies | `@eristack/entity-id` | `^0.1.0` |
| `package.json` | devDependencies | `@eristack/epoch` | `^0.1.4` |
| `package.json` | devDependencies | `@eristack/feedback` | `^0.1.1` |
| `package.json` | devDependencies | `@eristack/financial-ledger` | `^0.2.6` |
| `package.json` | devDependencies | `@eristack/hash-chained-ledger` | `^0.1.4` |
| `package.json` | devDependencies | `@eristack/iso-3166` | `^0.1.0` |
| `package.json` | devDependencies | `@eristack/jwt-auth` | `^0.4.6` |
| `package.json` | devDependencies | `@eristack/local-monorepo-versioning` | `^0.1.1` |
| `package.json` | devDependencies | `@eristack/money` | `^0.3.6` |
| `package.json` | devDependencies | `@eristack/multitab` | `^0.2.3` |
| `package.json` | devDependencies | `@eristack/pbac` | `^0.2.3` |
| `package.json` | devDependencies | `@eristack/qups` | `^0.3.4` |
| `package.json` | devDependencies | `@eristack/rbac` | `^0.2.3` |
| `package.json` | devDependencies | `@eristack/rest` | `^0.1.3` |
| `package.json` | devDependencies | `@eristack/spreadsheet-operator` | `^0.1.1` |
| `package.json` | devDependencies | `@eristack/stock-movement` | `^0.1.4` |
| `package.json` | devDependencies | `@eristack/timestamp` | `^0.1.5` |
| `package.json` | devDependencies | `@eristack/unlocode` | `^0.1.0` |
| `package.json` | devDependencies | `@eristack/valuations` | `^0.2.5` |
| `packages/contracts/package.json` | dependencies | `@eristack/money` | `^0.3.6` |
| `packages/contracts/package.json` | dependencies | `@eristack/qups` | `^0.3.4` |
| `packages/contracts/package.json` | dependencies | `@eristack/timestamp` | `^0.1.5` |
| `packages/db/package.json` | dependencies | `@eristack/backseat` | `^0.1.10` |
| `packages/db/package.json` | dependencies | `@eristack/data-grid` | `^0.2.6` |
| `packages/db/package.json` | dependencies | `@eristack/doc-number` | `^0.3.5` |
| `packages/db/package.json` | dependencies | `@eristack/drizzle` | `^0.1.1` |
| `packages/db/package.json` | dependencies | `@eristack/entity-id` | `^0.1.0` |
| `packages/db/package.json` | dependencies | `@eristack/epoch` | `^0.1.4` |
| `packages/db/package.json` | dependencies | `@eristack/idempotency` | `^0.1.1` |
| `packages/db/package.json` | dependencies | `@eristack/jwt-auth` | `^0.4.6` |
| `packages/db/package.json` | dependencies | `@eristack/rbac` | `^0.2.3` |
| `packages/domain/package.json` | dependencies | `@eristack/abac` | `^0.2.4` |
| `packages/domain/package.json` | dependencies | `@eristack/address` | `^0.1.1` |
| `packages/domain/package.json` | dependencies | `@eristack/contact` | `^0.1.0` |
| `packages/domain/package.json` | dependencies | `@eristack/data-grid` | `^0.2.6` |
| `packages/domain/package.json` | dependencies | `@eristack/doc-number` | `^0.3.5` |
| `packages/domain/package.json` | dependencies | `@eristack/email-address` | `^0.1.0` |
| `packages/domain/package.json` | dependencies | `@eristack/entity-id` | `^0.1.0` |
| `packages/domain/package.json` | dependencies | `@eristack/epoch` | `^0.1.4` |
| `packages/domain/package.json` | dependencies | `@eristack/financial-ledger` | `^0.2.6` |
| `packages/domain/package.json` | dependencies | `@eristack/hash-chained-ledger` | `^0.1.4` |
| `packages/domain/package.json` | dependencies | `@eristack/idempotency` | `^0.1.1` |
| `packages/domain/package.json` | dependencies | `@eristack/iso-3166` | `^0.1.0` |
| `packages/domain/package.json` | dependencies | `@eristack/jwt-auth` | `^0.4.6` |
| `packages/domain/package.json` | dependencies | `@eristack/money` | `^0.3.6` |
| `packages/domain/package.json` | dependencies | `@eristack/pbac` | `^0.2.3` |
| `packages/domain/package.json` | dependencies | `@eristack/person` | `^0.1.0` |
| `packages/domain/package.json` | dependencies | `@eristack/phone` | `^0.1.0` |
| `packages/domain/package.json` | dependencies | `@eristack/qups` | `^0.3.4` |
| `packages/domain/package.json` | dependencies | `@eristack/rbac` | `^0.2.3` |
| `packages/domain/package.json` | dependencies | `@eristack/stock-movement` | `^0.1.4` |
| `packages/domain/package.json` | dependencies | `@eristack/tax` | `^0.1.1` |
| `packages/domain/package.json` | dependencies | `@eristack/timestamp` | `^0.1.5` |
| `packages/domain/package.json` | dependencies | `@eristack/unlocode` | `^0.1.0` |
| `packages/domain/package.json` | dependencies | `@eristack/valuations` | `^0.2.5` |
| `packages/workshop/package.json` | dependencies | `@eristack/abac` | `^0.2.4` |
| `packages/workshop/package.json` | dependencies | `@eristack/backseat` | `^0.1.10` |
| `packages/workshop/package.json` | dependencies | `@eristack/data-grid` | `^0.2.6` |
| `packages/workshop/package.json` | dependencies | `@eristack/doc-number` | `^0.3.5` |
| `packages/workshop/package.json` | dependencies | `@eristack/drizzle` | `^0.1.1` |
| `packages/workshop/package.json` | dependencies | `@eristack/entity-id` | `^0.1.0` |
| `packages/workshop/package.json` | dependencies | `@eristack/epoch` | `^0.1.4` |
| `packages/workshop/package.json` | dependencies | `@eristack/file-manager` | `^0.1.3` |
| `packages/workshop/package.json` | dependencies | `@eristack/jwt-auth` | `^0.4.6` |
| `packages/workshop/package.json` | dependencies | `@eristack/money` | `^0.3.6` |
| `packages/workshop/package.json` | dependencies | `@eristack/pbac` | `^0.2.3` |
| `packages/workshop/package.json` | dependencies | `@eristack/qups` | `^0.3.4` |
| `packages/workshop/package.json` | dependencies | `@eristack/rbac` | `^0.2.3` |
| `packages/workshop/package.json` | dependencies | `@eristack/rest` | `^0.1.3` |
| `packages/workshop/package.json` | dependencies | `@eristack/timestamp` | `^0.1.5` |

**FACT** (read `package.json` under `/Users/michaellam/Desktop/CVentures/tiga-sekawan-erp`, excluding `node_modules`; 7 workspace manifests.)

## Tiga Sekawan — imports by package/subpath (table, descending)

| Package/subpath | Import statements |
| --- | ---: |
| `@eristack/timestamp` | 97 |
| `@eristack/data-grid` | 55 |
| `@eristack/money` | 55 |
| `@eristack/multitab/react/tanstack` | 45 |
| `@eristack/backseat` | 44 |
| `@eristack/ai-knowledge` | 23 |
| `@eristack/qups` | 18 |
| `@eristack/doc-number` | 16 |
| `@eristack/pbac` | 16 |
| `@eristack/rbac` | 16 |
| `@eristack/spreadsheet-operator` | 15 |
| `@eristack/entity-id` | 14 |
| `@eristack/abac` | 13 |
| `@eristack/jwt-auth` | 13 |
| `@eristack/data-grid/react` | 13 |
| `@eristack/epoch` | 12 |
| `@eristack/epoch/react` | 12 |
| `@eristack/form-ui` | 11 |
| `@eristack/jwt-auth/react` | 10 |
| `@eristack/list-shell` | 10 |
| `@eristack/unlocode` | 8 |
| `@eristack/tax` | 8 |
| `@eristack/drizzle` | 7 |
| `@eristack/feedback` | 7 |
| `@eristack/financial-ledger` | 6 |
| `@eristack/iso-3166` | 6 |
| `@eristack/local-monorepo-versioning` | 6 |
| `@eristack/stock-movement` | 6 |
| `@eristack/valuations` | 6 |
| `@eristack/doc-shell` | 6 |
| `@eristack/hash-chained-ledger` | 5 |
| `@eristack/multitab` | 5 |
| `@eristack/spreadsheet-operator/react` | 5 |
| `@eristack/idempotency` | 5 |
| `@eristack/data-grid/client` | 5 |
| `@eristack/file-manager` | 5 |
| `@eristack/ai-ticket-generator` | 4 |
| `@eristack/ai-workflow` | 4 |
| `@eristack/rest` | 4 |
| `@eristack/address` | 4 |
| `@eristack/contact` | 4 |
| `@eristack/email-address` | 4 |
| `@eristack/person` | 4 |
| `@eristack/phone` | 4 |
| `@eristack/backseat/express` | 3 |
| `@eristack/doc-number/drizzle` | 3 |
| `@eristack/data-grid/backseat` | 3 |
| `@eristack/drizzle/schema` | 3 |
| `@eristack/data-grid/drizzle` | 3 |
| `@eristack/jwt-auth/rest` | 3 |
| `@eristack/idempotency/drizzle` | 2 |
| `@eristack/local-monorepo-versioning/node` | 2 |
| `@eristack/health` | 2 |
| `@eristack/rate-limit` | 2 |
| `@eristack/backseat/drizzle` | 2 |
| `@eristack/master-detail` | 2 |
| `@eristack/spreadsheet-render` | 2 |
| `@eristack/jwt-auth/drizzle` | 2 |
| `@eristack/rbac/drizzle` | 2 |
| `@eristack/epoch/drizzle` | 2 |
| `@eristack/entity-id/drizzle` | 2 |
| `@eristack/feedback/react` | 2 |
| `@eristack/jwt-auth/backseat` | 2 |
| `@eristack/file-manager/rest` | 2 |
| `@eristack/financial-ledger/drizzle` | 1 |
| `@eristack/hash-chained-ledger/drizzle` | 1 |
| `@eristack/stock-movement/drizzle` | 1 |
| `@eristack/valuations/drizzle` | 1 |
| `@eristack/entity-id/zod` | 1 |
| `@eristack/backseat/testing` | 1 |
| `@eristack/backseat/react` | 1 |
| `@eristack/line-grid` | 1 |
| `@eristack/file-manager/client` | 1 |
| `@eristack/idempotency/client` | 1 |
| `@eristack/epoch/client` | 1 |
| `@eristack/backseat/client` | 1 |
| `@eristack/jwt-auth/client` | 1 |
| `@eristack/abac/react` | 1 |
| `@eristack/pbac/react` | 1 |
| `@eristack/timestamp/react` | 1 |
| `@eristack/doc-number/backseat` | 1 |
| `@eristack/epoch/backseat` | 1 |
| `@eristack/rbac/backseat` | 1 |
| `@eristack/file-manager/backseat` | 1 |
| `@eristack/file-manager/testing` | 1 |
| `@eristack/file-manager/s3` | 1 |
| `@eristack/pbac/backseat` | 1 |
| `@eristack/abac/backseat` | 1 |
| `@eristack/backseat/workshop` | 1 |
| `@eristack/data-grid/rest` | 1 |
| `@eristack/backseat/store` | 1 |
| `@eristack/backseat/seeds` | 1 |
| `@eristack/money/react` | 1 |

**FACT** (`rg -n --no-heading "['\"]@eristack/[^'\"]+['\"]" /Users/michaellam/Desktop/CVentures/tiga-sekawan-erp --glob '!**/node_modules/**' --glob '!**/dist/**' --glob '!**/pnpm-lock.yaml'` → 711 quoted import strings.)

### Distinct files per package

| Package | Distinct files |
| --- | ---: |
| `@eristack/timestamp` | 93 |
| `@eristack/data-grid` | 53 |
| `@eristack/money` | 53 |
| `@eristack/backseat` | 48 |
| `@eristack/multitab` | 47 |
| `@eristack/jwt-auth` | 26 |
| `@eristack/epoch` | 24 |
| `@eristack/doc-number` | 15 |
| `@eristack/entity-id` | 14 |
| `@eristack/pbac` | 14 |
| `@eristack/rbac` | 14 |
| `@eristack/qups` | 13 |
| `@eristack/abac` | 10 |
| `@eristack/form-ui` | 10 |
| `@eristack/list-shell` | 10 |
| `@eristack/spreadsheet-operator` | 10 |
| `@eristack/drizzle` | 8 |
| `@eristack/idempotency` | 8 |
| `@eristack/tax` | 7 |
| `@eristack/file-manager` | 6 |
| `@eristack/unlocode` | 6 |
| `@eristack/doc-shell` | 5 |
| `@eristack/feedback` | 5 |
| `@eristack/local-monorepo-versioning` | 5 |
| `@eristack/address` | 4 |
| `@eristack/contact` | 4 |
| `@eristack/email-address` | 4 |
| `@eristack/iso-3166` | 4 |
| `@eristack/person` | 4 |
| `@eristack/phone` | 4 |
| `@eristack/rest` | 4 |
| `@eristack/ai-knowledge` | 3 |
| `@eristack/financial-ledger` | 3 |
| `@eristack/hash-chained-ledger` | 3 |
| `@eristack/stock-movement` | 3 |
| `@eristack/valuations` | 3 |
| `@eristack/ai-ticket-generator` | 2 |
| `@eristack/ai-workflow` | 2 |
| `@eristack/health` | 2 |
| `@eristack/master-detail` | 2 |
| `@eristack/rate-limit` | 2 |
| `@eristack/spreadsheet-render` | 2 |
| `@eristack/line-grid` | 1 |

**FACT** (same `rg` pass; one row per file path containing at least one match.)

## Tiga Sekawan — packages never imported though declared (list)

- *(none)*

**FACT** (43 distinct packages declared in workspace `package.json` files; 43 distinct packages seen in import scan — sets match.)

## Backseat usage (files and lines, plus the yes/no statements)

| File | Line | Content (truncated) |
| --- | ---: | --- |
| `AGENTS.md` | 24 | `for: "defineErpCollection manifests in @eristack/drizzle/schema, CollectionDocumentStore port, createDrizzleBackseatS...` |
| `AGENTS.md` | 82 | `- id: "@eristack/backseat#backseat-core"` |
| `AGENTS.md` | 83 | `run: "pnpm dlx @tanstack/intent@latest load @eristack/backseat#backseat-core"` |
| `AGENTS.md` | 84 | `for: "@eristack/backseat: frontend-first in-browser REST engine — flexible registerRoute controllers, registerAction,...` |
| `AGENTS.md` | 114 | `for: "@eristack/feedback createBusy().run(work, label) nested counter; runFeedbackSequence confirm→busy→callbacks; cr...` |
| `IMPLEMENTATION.md` | 537 | `**Decision (2026-08-27):** ship a **full frontend mockup** on `@eristack/backseat` (IndexedDB) before Express/Drizzle...` |
| `IMPLEMENTATION.md` | 3438 | `11. **Horizon A:** load `@eristack/backseat#backseat-core` and `@eristack/ai-knowledge#upgrading-eristack` (Backseat ...` |
| `apps/api/package.json` | 21 | `"@eristack/backseat": "^0.1.10",` |
| `apps/api/src/compose.ts` | 11 | `import type { Backseat } from "@eristack/backseat";` |
| `apps/api/src/http/map-domain-error.ts` | 7 | `} from "@eristack/backseat/express";` |
| `apps/api/src/http/workshop-proxy.ts` | 1 | `import type { Backseat, HttpMethod } from "@eristack/backseat";` |
| `apps/web/package.json` | 18 | `"@eristack/backseat": "^0.1.10",` |
| `apps/web/src/components/backseat-app-providers.tsx` | 5 | `import type { Backseat } from "@eristack/backseat";` |
| `apps/web/src/components/backseat-app-providers.tsx` | 33 | `import("@eristack/backseat/react"),` |
| `apps/web/src/data/save-versioned-document.ts` | 1 | `import { patchDocumentWithExpectedVersion } from "@eristack/backseat/client";` |
| `apps/web/src/lib/feedback/toast.ts` | 1 | `import { createErrorCatalog } from "@eristack/backseat/express";` |
| `package.json` | 54 | `"@eristack/backseat": "^0.1.10",` |
| `package.json` | 89 | `"@eristack/backseat",` |
| `packages/contracts/src/error-catalog.ts` | 1 | `/** Client disposition for a JSON error envelope. Matches `@eristack/backseat` catalog. */` |
| `packages/db/package.json` | 17 | `"@eristack/backseat": "^0.1.10",` |
| `packages/db/src/documents/list-scope.ts` | 1 | `import type { BackseatCollectionFilter } from "@eristack/backseat";` |
| `packages/db/src/documents/store.ts` | 10 | `} from "@eristack/backseat";` |
| `packages/db/src/documents/store.ts` | 16 | `import { createDrizzleBackseatStore as createFallbackDocumentStore } from "@eristack/backseat/drizzle";` |
| `packages/db/src/lists/job-register-patch.ts` | 1 | `import type { BackseatStore } from "@eristack/backseat";` |
| `packages/db/src/lists/job-register.ts` | 1 | `import type { BackseatStore } from "@eristack/backseat";` |
| `packages/db/src/lists/register-index.ts` | 1 | `import type { BackseatStore } from "@eristack/backseat";` |
| `packages/db/src/ports/cost-sheets.ts` | 1 | `import type { BackseatStore } from "@eristack/backseat";` |
| `packages/db/src/ports/invoices.ts` | 1 | `import type { BackseatStore } from "@eristack/backseat";` |
| `packages/db/src/ports/invoices.ts` | 2 | `import { executeBackseatList } from "@eristack/data-grid/backseat";` |
| `packages/db/src/ports/jobs.ts` | 1 | `import type { BackseatStore } from "@eristack/backseat";` |
| `packages/db/src/ports/jobs.ts` | 2 | `import { executeBackseatList } from "@eristack/data-grid/backseat";` |
| `packages/db/src/ports/logistics-store.ts` | 1 | `import type { BackseatStore, TransactionalStore } from "@eristack/backseat";` |
| `packages/db/src/ports/masters.ts` | 1 | `import type { BackseatStore } from "@eristack/backseat";` |
| `packages/db/src/ports/payments.ts` | 1 | `import type { BackseatStore } from "@eristack/backseat";` |
| `packages/db/src/ports/payments.ts` | 2 | `import { executeBackseatList } from "@eristack/data-grid/backseat";` |
| `packages/db/src/repositories/cost-sheets.ts` | 1 | `import { BackseatVersionConflictError } from "@eristack/backseat";` |
| `packages/db/src/repositories/invoices.ts` | 1 | `import { BackseatVersionConflictError } from "@eristack/backseat";` |
| `packages/db/src/repositories/jobs.ts` | 1 | `import { BackseatVersionConflictError } from "@eristack/backseat";` |
| `packages/db/src/repositories/payments.ts` | 1 | `import { BackseatVersionConflictError } from "@eristack/backseat";` |
| `packages/db/src/schema/platform.ts` | 27 | `import { createBackseatDocumentTables } from "@eristack/backseat/drizzle";` |
| `packages/workshop/package.json` | 26 | `"@eristack/backseat": "^0.1.10",` |
| `packages/workshop/src/access/abac.ts` | 2 | `import { registerAbacBackseat } from "@eristack/abac/backseat";` |
| `packages/workshop/src/access/assignment-scope.ts` | 2 | `import type { BackseatHandlerContext } from "@eristack/backseat";` |
| `packages/workshop/src/access/assignment-scope.ts` | 3 | `import { JWT_AUTH_COLLECTIONS } from "@eristack/jwt-auth/backseat";` |
| `packages/workshop/src/access/guards.ts` | 1 | `import type { BackseatHandlerContext } from "@eristack/backseat";` |
| `packages/workshop/src/access/invoice-side-access.ts` | 1 | `import type { BackseatHandlerContext } from "@eristack/backseat";` |
| `packages/workshop/src/access/pbac.ts` | 2 | `import { registerPbacBackseat } from "@eristack/pbac/backseat";` |
| `packages/workshop/src/access/rbac.ts` | 5 | `} from "@eristack/rbac/backseat";` |
| `packages/workshop/src/access/rest-request.ts` | 1 | `import type { BackseatHandlerContext } from "@eristack/backseat";` |
| `packages/workshop/src/core/api.ts` | 6 | `} from "@eristack/backseat";` |
| `packages/workshop/src/core/api.ts` | 7 | `import { createIndexedDbBackseatStore } from "@eristack/backseat/store";` |
| `packages/workshop/src/core/api.ts` | 8 | `import { createErpDemoSnapshot } from "@eristack/backseat/seeds";` |
| `packages/workshop/src/core/http.ts` | 8 | `} from "@eristack/backseat";` |
| `packages/workshop/src/core/http.ts` | 14 | `} from "@eristack/backseat/express";` |
| `packages/workshop/src/core/http.ts` | 61 | `/** @deprecated Prefer `versionConflict` from `@eristack/backseat`. */` |
| `packages/workshop/src/core/job-mutation.ts` | 10 | `import type { BackseatResponse, TransactionalStore } from "@eristack/backseat";` |
| `packages/workshop/src/core/operations-sources.ts` | 1 | `import type { BackseatStore } from "@eristack/backseat";` |
| `packages/workshop/src/core/queue-audit.ts` | 1 | `import type { TransactionalStore } from "@eristack/backseat";` |
| `packages/workshop/src/routes/files.ts` | 1 | `import type { BackseatHandlerContext, BackseatResponse } from "@eristack/backseat";` |
| `packages/workshop/src/routes/invoices.ts` | 5 | `import { jsonError } from "@eristack/backseat";` |
| `packages/workshop/src/routes/job-down-payments.ts` | 32 | `import type { BackseatHandlerContext } from "@eristack/backseat";` |
| `packages/workshop/src/routes/jobs.ts` | 10 | `} from "@eristack/backseat";` |
| `packages/workshop/src/routes/marketing-incentives.ts` | 21 | `import type { BackseatHandlerContext } from "@eristack/backseat";` |
| `packages/workshop/src/routes/masters.ts` | 1 | `import { jsonError } from "@eristack/backseat";` |
| `packages/workshop/src/routes/payments.ts` | 1 | `import { jsonError } from "@eristack/backseat";` |
| `packages/workshop/src/routes/pph23-receipts.ts` | 20 | `import type { BackseatHandlerContext } from "@eristack/backseat";` |
| `packages/workshop/src/routes/users.ts` | 1 | `import { jsonError } from "@eristack/backseat";` |
| `packages/workshop/src/server-boot.ts` | 1 | `import { bootWorkshopServer } from "@eristack/backseat/workshop";` |
| `packages/workshop/src/spine/auth.ts` | 11 | `} from "@eristack/jwt-auth/backseat";` |
| `packages/workshop/src/spine/doc-number.ts` | 10 | `} from "@eristack/doc-number/backseat";` |
| `packages/workshop/src/spine/epoch.ts` | 5 | `} from "@eristack/epoch/backseat";` |
| `packages/workshop/src/spine/file-manager.ts` | 2 | `import { createBackseatFileRecordStore } from "@eristack/file-manager/backseat";` |
| `scripts/workshop-routes-snapshot.mjs` | 11 | `import { assertRoutesSnapshotsEqual } from "@eristack/backseat/testing";` |

**FACT** (`rg -n --no-heading '@eristack/(?:backseat|[a-z0-9-]+/backseat)'` on consumer, excluding `node_modules`, `dist`, `pnpm-lock.yaml`.)

*uses backseat in production code:* **yes** — **FACT** (60 reference lines in `apps/` and `packages/` source, excluding tests, scripts, and manifests).

*only in dev/seed/test code:* **yes** — **FACT** (additional references in `apps/web/src/features/backseat/`, `backseat/testing`, `file-manager/testing`, and `.eristack/*.md` documentation).

## apps/web — imports by package/subpath

| Package/subpath | Import statements |
| --- | ---: |
| `@eristack/ai-knowledge` | 10 |
| `@eristack/oauth` | 4 |
| `@eristack/comms` | 4 |
| `@eristack/iso-3166` | 4 |
| `@eristack/payment-manager` | 4 |
| `@eristack/money` | 4 |
| `@eristack/file-manager` | 4 |
| `@eristack/rest` | 3 |
| `@eristack/design-system` | 3 |
| `@eristack/jwt-auth` | 3 |
| `@eristack/data-grid` | 3 |
| `@eristack/spreadsheet-operator` | 2 |
| `@eristack/ai-ticket-generator` | 2 |
| `@eristack/currency-pair` | 2 |
| `@eristack/timestamp` | 2 |
| `@eristack/uom` | 2 |
| `@eristack/percent` | 2 |
| `@eristack/fraction` | 2 |
| `@eristack/business-calendar` | 2 |
| `@eristack/fiscal-calendar` | 2 |
| `@eristack/address` | 2 |
| `@eristack/checksum` | 2 |
| `@eristack/dimension` | 2 |
| `@eristack/geo` | 2 |
| `@eristack/entity-id` | 2 |
| `@eristack/person` | 2 |
| `@eristack/phone` | 2 |
| `@eristack/email-address` | 2 |
| `@eristack/contact` | 2 |
| `@eristack/payment-instrument` | 2 |
| `@eristack/unlocode` | 2 |
| `@eristack/id-wilayah` | 2 |
| `@eristack/doc-number` | 2 |
| `@eristack/qups` | 2 |
| `@eristack/stock-movement` | 2 |
| `@eristack/financial-ledger` | 2 |
| `@eristack/rounding-policy` | 2 |
| `@eristack/tax` | 2 |
| `@eristack/valuations` | 2 |
| `@eristack/doc-transitions` | 2 |
| `@eristack/idempotency` | 2 |
| `@eristack/outbox` | 2 |
| `@eristack/email-template` | 2 |
| `@eristack/rbac` | 2 |
| `@eristack/rate-limit` | 2 |
| `@eristack/spreadsheet-render` | 2 |
| `@eristack/abac` | 2 |
| `@eristack/api-key` | 2 |
| `@eristack/pbac` | 2 |
| `@eristack/pdf-render` | 2 |
| `@eristack/hash-chained-ledger` | 2 |
| `@eristack/health` | 2 |
| `@eristack/epoch` | 2 |
| `@eristack/backseat` | 2 |
| `@eristack/form-ui` | 2 |
| `@eristack/list-shell` | 2 |
| `@eristack/filter-builder` | 2 |
| `@eristack/feedback` | 2 |
| `@eristack/line-grid` | 2 |
| `@eristack/doc-shell` | 2 |
| `@eristack/policy-ui` | 2 |
| `@eristack/master-detail` | 2 |
| `@eristack/command-palette` | 2 |
| `@eristack/logger` | 2 |
| `@eristack/drizzle-kit-helpers` | 2 |
| `@eristack/drizzle` | 2 |
| `@eristack/vercel-adapters` | 2 |
| `@eristack/comms/resend` | 1 |
| `@eristack/web` | 1 |
| `@eristack/entity-id/drizzle` | 1 |
| `@eristack/stock-movement/drizzle` | 1 |
| `@eristack/valuations/drizzle` | 1 |
| `@eristack/oauth/client` | 1 |
| `@eristack/oauth/express` | 1 |
| `@eristack/comms/sendgrid` | 1 |
| `@eristack/comms/express` | 1 |
| `@eristack/rbac/drizzle` | 1 |
| `@eristack/hash-chained-ledger/drizzle` | 1 |
| `@eristack/health/express` | 1 |
| `@eristack/epoch/drizzle` | 1 |
| `@eristack/file-manager/s3` | 1 |
| `@eristack/file-manager/express` | 1 |
| `@eristack/payment-manager/stripe` | 1 |
| `@eristack/payment-manager/express` | 1 |
| `@eristack/opinion` | 1 |
| `@eristack/opinion/express` | 1 |
| `@eristack/backseat/store` | 1 |
| `@eristack/backseat/seeds` | 1 |
| `@eristack/design-system/react` | 1 |
| `@eristack/feedback/react` | 1 |
| `@eristack/spreadsheet-operator/react` | 1 |
| `@eristack/multitab` | 1 |
| `@eristack/multitab/react/tanstack` | 1 |
| `@eristack/logger/express` | 1 |
| `@eristack/local-monorepo-versioning` | 1 |

**FACT** (same `rg` import pattern on `/Users/michaellam/Desktop/CVentures/business-libs/apps/web` excluding `node_modules` and `dist` → 186 strings, 95 subpaths, 71 packages.)

## Co-usage pairs (top 20)

| Files sharing both packages | Package A | Package B |
| ---: | --- | --- |
| 20 | `@eristack/money` | `@eristack/timestamp` |
| 11 | `@eristack/backseat` | `@eristack/jwt-auth` |
| 11 | `@eristack/data-grid` | `@eristack/epoch` |
| 11 | `@eristack/epoch` | `@eristack/jwt-auth` |
| 11 | `@eristack/jwt-auth` | `@eristack/rbac` |
| 11 | `@eristack/qups` | `@eristack/timestamp` |
| 10 | `@eristack/backseat` | `@eristack/timestamp` |
| 10 | `@eristack/doc-number` | `@eristack/epoch` |
| 10 | `@eristack/doc-number` | `@eristack/jwt-auth` |
| 10 | `@eristack/doc-number` | `@eristack/rbac` |
| 10 | `@eristack/epoch` | `@eristack/rbac` |
| 9 | `@eristack/backseat` | `@eristack/data-grid` |
| 9 | `@eristack/backseat` | `@eristack/pbac` |
| 9 | `@eristack/money` | `@eristack/qups` |
| 9 | `@eristack/pbac` | `@eristack/timestamp` |
| 8 | `@eristack/abac` | `@eristack/jwt-auth` |
| 8 | `@eristack/backseat` | `@eristack/rbac` |
| 8 | `@eristack/form-ui` | `@eristack/timestamp` |
| 7 | `@eristack/abac` | `@eristack/backseat` |
| 7 | `@eristack/abac` | `@eristack/pbac` |

**FACT** (pairs counted when the same source file contains import strings for both packages; same consumer import scan.)

## Totals: distinct packages used, distinct subpaths used

- Tiga Sekawan: **43** distinct `@eristack/*` packages, **93** distinct subpaths, **711** import statement strings — **FACT** (sum of subpath table = 711).
- `apps/web`: **71** distinct packages, **95** distinct subpaths, **186** import strings — **FACT**.
- Declared in consumer manifests: **43** distinct `@eristack/*` packages — **FACT**.

## Consumer git status (after)

```
 M .eristack/knowledge/eristack-adoption-2026-09-27.md
 M .eristack/tickets/20261014-203500-suggestion-consumer-platform-seams-tiga-sekawan.md
?? .eristack/tickets/20261219-082200-suggestion-eristack-consumer-audit-revamp-tiga-sekawan.md
```

**FACT** (unchanged; read-only recon.)

## Blockers

(none)
