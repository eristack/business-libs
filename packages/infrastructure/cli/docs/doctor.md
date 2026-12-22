---
title: Doctor
description: Run eristack doctor on a generated app. Findings name the standard, file, line, and skill to load. Exit code 1 on errors. Never writes files.
---

# Doctor

`eristack doctor [--cwd dir] [--json] [--fix-hints]` runs static checks on a generated or hand-edited app. Core checks are pure functions over a virtual file map (`path → text`). The Node reader skips `node_modules`, `.git`, `dist`, and `.tmp-smoke`.

Doctor never writes files. `--json` prints JSON only on stdout. Exit code is `1` when any finding has severity `error`. Hash mismatches on generated files are `info` and do not fail the run.

## Finding shape

Each finding has `standardId`, `severity`, `file`, `line`, `message`, and `skill`. `skill` is a real `@eristack/...#skill` id. `--fix-hints` adds a `hint` field.

```bash
node packages/infrastructure/cli/dist/cli.js doctor --cwd my-erp --json
```

After `init`, run doctor, fix what it reports, and load the named skill.

## Checks in this version

| Check | Standard | What it catches |
| --- | --- | --- |
| `float-money` | `multi-currency-money` | `Number()` / `parseFloat()` on amount, price, total, or quantity; numeric literals in those keys; float/real/double amount columns |
| `memory-store-imports` | `durable-by-default` | `createMemory*Store` imports in non-test code |
| `create-memory-production` | `durable-by-default` | `createMemory*()` store factories on production paths |
| `uuid-v7-ids` | `uuid-v7-ids` | serial, identity, `gen_random_uuid()`, or missing UUID v7 generated ids |
| `generated-hash-mismatch` | `schema-first-tables` | Ownership hash no longer matches the file body (`info`) |
| `eristack-json-mismatch` | `layering` | `eristack.json` answers that no longer match the files present |
| `post-idempotency` | `idempotent-writes` | Document or inventory POST routes without Idempotency-Key handling |
| `patch-expected-version` | `optimistic-locking` | Document PATCH without `expectedVersion` |
| `error-envelope-409` | `error-envelope` | `status(409)` with a body that is not `{ error: { code, message } }` |
| `missing-standard-packages` | `durable-by-default` | Required `@eristack/*` packages missing from `package.json` |
| `catalog-ranges` | `i18n-and-testing` | `@eristack/*` ranges that are not the CLI catalog, `workspace:`, `link:`, or `file:` |
| `env-secrets` | `auth-and-roles` | Committed `.env` secrets (`SECRET`, `PASSWORD`, `TOKEN`, …) |
| `layering` | `layering` | Missing `apps/api`, `packages/domain`, `packages/db`, `packages/contracts`; domain importing Express, Nest, or React |
| `i18n-and-testing` | `i18n-and-testing` | Missing `locales/en` + `locales/id`, mismatched keys, missing Vitest or CI workflow |
| `operations` | `operations` | API missing `/health`, `createHealthRegistry`, `createRateLimiter`, or structured logging |
| `document-lines` | `document-lines` | Documents present without `calculateLine` |
| `document-numbering` | `document-numbering` | Documents present without `createDocNumber` |
| `schema-first-tables` | `schema-first-tables` | Missing `packages/db/schema/*.schema.ts` or `eristack-schema check` |
| `auth-and-roles` | `auth-and-roles` | Missing `createJwtAuth` or `createRbac` |
| `list-and-cache` | `list-and-cache` | Missing `executeDrizzleList` / `executePrismaList` |
| `document-lifecycle` | `document-lifecycle` | Documents without pbac / doc-transitions |
| `optimistic-version-column` | `optimistic-locking` | Document schema without a `version` column |

Generated stub drivers (`createMemoryPaymentDriver`, `createMemoryCommsDriver`, `createMemoryOAuthIdpDriver`) and the Horizon A `createMemoryBackseatStore` are allowed. Auth, partner-key, and master-data POST routes are outside the idempotency check because the generated templates do not put Idempotency-Key on those paths.

## Standards without a static check yet

These `doctorCheck` texts need runtime or semantic proof the current templates do not yet make statically obvious:

- `time-model` — fiscal calendar and business-day calls are module-specific; a minimal documents app does not call them
- `party-data` — generated write paths do not yet call `normalizeE164` / `normalizeEmail` / `normalizeAlpha2`
- FX `formatPairKey` and `createRoundingPolicyRegistry` — not wired in the current templates
- ESLint `import/no-restricted-paths` — generated apps have no ESLint config
- CI `schema:check` and API boot — generated `ci.yml` currently runs install, typecheck, and test

After `eristack add`, run doctor again. See [Add](./add.md).

## Fixtures

Each check has a tiny broken app under `tests/fixtures/doctor/<check-id>/`. A clean `init` of the minimal answers, and every phase 2/3 matrix cell composed in memory, must report zero errors.
