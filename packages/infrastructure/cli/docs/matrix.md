---
title: Matrix
description: How the CLI CI matrix generates, installs, typechecks, and boots each offered answer cell, and how to run the same script locally.
---

# Matrix

The matrix proves every offered combination by generating a real app, linking workspace `@eristack/*` packages, installing, checking schema, typechecking, testing, booting against Postgres, then hitting `/health`, login, and a multi-currency numbered document.

A combination that cannot pass this cell stays unoffered. An option is offered only after its CI cell is green.

## Cells

Defined in `tests/matrix.answers.json`.

Set id `phase1` (pull-request job):

| id | answers |
| --- | --- |
| `p1-express-drizzle-node` | Minimal API-only, `deploy=node` |
| `p1-express-drizzle-vercel` | Same with `deploy=vercel` |
| `p1-document-defaults` | `archetype=document-erp` plus the phase 1 locked answers, `deploy=node` |
| `p2-nest-drizzle-node` | Same as the minimal Node cell with `http=nest` |
| `p2-nest-drizzle-vercel` | Nest + Drizzle with `deploy=vercel` |
| `p2-oauth-client-express-drizzle` | Express + Drizzle with `signIn=[oauth-client]` |
| `p2-magic-link-express-drizzle` | Express + Drizzle with `signIn=[magic-link]` |
| `p2-api-keys-express-drizzle` | Express + Drizzle with `signIn=[api-keys]` |
| `p2-abac-express-drizzle` | Express + Drizzle with `authorization=rbac-abac` |
| `add-tenancy` | Minimal app, then `eristack add tenancy`, then the tenancy HTTP flow |
| `add-accounting` | Minimal app, then `eristack add accounting`, then the accounting HTTP flow |
| `add-both` | Minimal app, then `eristack add api-keys` and `eristack add tenancy`, then the tenancy HTTP flow, then `doctor` reports zero errors |
| `p2-react-express-drizzle` | React web app on Express + Drizzle; boots API and web preview |
| `p2-react-backseat-first` | React + Backseat-first; boots web preview on the mock, then the API |
| `p4-qa-react-express-drizzle` | React + `qa=playwright`; install Chromium, boot API and web, run the crawl spec |

Phase 1 Express cells use `http=express`. Nest cells use `http=nest`. Shared answers: `orm=drizzle`, `sibling=none`, `tenancy=single`, `gateway=none`, `frontend=api-only`, `buildOrder=backend-first`, `modules=[documents]`, `signIn=[]`, `authorization=rbac`. Phase 3 cells add one module at a time (`accounting`, `inventory`, `payments`, `messaging`, `files`).

Set id `pairwise` (nightly job): Express + Drizzle cells that cover every pair among `accounting`, `inventory`, `payments`, `messaging`, and `files`, with `documents` always on, plus one cell with all six modules. Inventory cells use `costing=fifo`. Each pairwise cell runs the same generate / install / typecheck / test / migrate / boot / HTTP / doctor flow as the phase 1 cells.

| id | modules |
| --- | --- |
| `pw-accounting-inventory` | documents, accounting, inventory |
| `pw-accounting-payments` | documents, accounting, payments |
| `pw-accounting-messaging` | documents, accounting, messaging |
| `pw-accounting-files` | documents, accounting, files |
| `pw-inventory-payments` | documents, inventory, payments |
| `pw-inventory-messaging` | documents, inventory, messaging |
| `pw-inventory-files` | documents, inventory, files |
| `pw-payments-messaging` | documents, payments, messaging |
| `pw-payments-files` | documents, payments, files |
| `pw-messaging-files` | documents, messaging, files |
| `pw-all-modules` | documents, accounting, inventory, payments, messaging, files |

## What one cell does

1. Write the cell answers to a temp dir under `.tmp-smoke/`.
2. `node dist/cli.js init <app> --answers answers.json --yes --json --no-install --no-git --link-workspace <repoRoot>`.
3. `pnpm install --no-frozen-lockfile` inside the generated app. The generated `pnpm-workspace.yaml` keeps that install off the business-libs root lockfile. The first install writes `pnpm-lock.yaml` in the temp app.
4. `pnpm schema:check`, `pnpm typecheck`, `pnpm test` with `APP_DB_DIALECT=sqlite`.
5. Create Postgres database `eristack_cli_matrix` (or `ERISTACK_MATRIX_DB`), then `drizzle-kit migrate --config drizzle.config.pgsql.ts` in `packages/db`.
6. Boot the API: `pnpm --filter @<project>/api start` for `deploy=node`, or a small HTTP wrapper around the Vercel handler for `deploy=vercel`.
7. `GET /health`, register, login, `POST /documents` with two currencies and an `Idempotency-Key`.
8. React cells build and preview `apps/web`. When `qa=playwright`, the cell runs `pnpm exec playwright install chromium` in `apps/web`, then `playwright test qa/crawl.spec.ts`. If Chromium cannot be installed (offline), the cell still typechecks and runs `playwright test --list`.
7. `GET /health`, register, login, `POST /documents` with two currencies and an `Idempotency-Key`. Module cells then run the matching accounting, inventory, payments, messaging, or files HTTP flow.
8. Pairwise cells finish with `eristack doctor --json` and require zero errors.

SQLite tests in the generated app do not replace the Postgres boot. Linking uses the workspace, not a registry publish. The script never runs `pnpm install` at the business-libs root.

## CI

`.github/workflows/cli-matrix.yml` runs the `phase1` set on pull requests that touch this package or the libraries the generated app imports, and on `workflow_dispatch`. A nightly schedule runs the `pairwise` set. Each job starts Postgres 16, installs the workspace, builds `@eristack/access`, `@eristack/business`, `@eristack/cli`, `@eristack/drizzle`, `@eristack/files`, `@eristack/iso-3166`, `@eristack/messaging`, `@eristack/payments`, `@eristack/primitives`, `@eristack/runtime`, and `@eristack/schema`, then:

```bash
node scripts/matrix.mjs --set phase1
node scripts/matrix.mjs --set pairwise
```

from `packages/infrastructure/cli`. `DATABASE_URL` points at the service database; the script rewrites the path to `ERISTACK_MATRIX_DB` (default `eristack_cli_matrix`).

## Run locally

Postgres must accept connections. Default when `DATABASE_URL` is unset: `postgres://localhost:5432/postgres`.

```bash
pnpm --filter @eristack/cli build
cd packages/infrastructure/cli
node scripts/matrix.mjs --set phase1
ERISTACK_MATRIX_DB=eristack_cli_combo node scripts/matrix.mjs --set pairwise
ERISTACK_MATRIX_DB=eristack_cli_mixed node scripts/matrix.mjs --set modules-options
ERISTACK_MATRIX_DB=eristack_cli_full node scripts/matrix.mjs --set full-options
```

One cell:

```bash
node scripts/matrix.mjs --set phase1 --cell p1-express-drizzle-node
ERISTACK_MATRIX_DB=eristack_cli_qa node scripts/matrix.mjs --set phase1 --cell p4-qa-react-express-drizzle
node scripts/matrix.mjs --set pairwise --cell pw-all-modules
```

JSON result on stdout:

```bash
node scripts/matrix.mjs --set phase1 --json
```

`--help` prints `Usage: node scripts/matrix.mjs --set phase1|pairwise|options-pairwise|modules-options|full-options [--cell <id>] [--json]`.

The human table lists each cell as `green` or `red` and ends with `n/n green`. Exit code is 0 only when every selected cell is green. Build `dist/cli.js` first; the script exits if that file is missing.

## Options and modules together (nightly)

`--set options-pairwise` runs 14 cells (`op-01` to `op-14`) with only the documents module. They cover the pairs among http, orm, sibling, tenancy, gateway, frontend, buildOrder, deploy, signIn, authorization and qa.

`--set modules-options` runs 5 cells (`mo-01` to `mo-05`) that mix modules with the other options. `mo-01` is the fullest single-tenant app: every module, every sign-in extra, ABAC, React, Backseat-first and the Playwright preset. Together the five cells use the costing methods that phase 1 does not.

`--set full-options` runs 5 cells (`fo-01` to `fo-05`) with every sign-in extra, ABAC and React on each mix of server, ORM and tenancy that the modules do not cover. Three choices can clash where every pair of them works.

Two unit tests keep this complete:

- `tests/matrix.test.ts` fails when the resolver accepts a pair of choices that no cell generates.
- `tests/compose.test.ts` builds every accepted pair, and every app with everything on, in memory. It fails on a missing marker or a name declared or imported twice.

React cells on a multi-tenant app open the web app on `acme.localhost`, so the browser sends a tenant host. Pull requests run `phase1`. The nightly run and manual dispatch run the other sets.
