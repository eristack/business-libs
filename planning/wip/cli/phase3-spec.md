# Phase 3 delegation spec: modules

Phase 3 of [`overview.md`](./overview.md). Each module is a layer (`module-<name>`) that adds routes, tables, domain code and tests to a generated app, and becomes `offered` only when its matrix cell is green (generate, link, install, schema check, typecheck, test, boot on Postgres, exercise the module end to end).

## Shared rules

Same as phase 2 (see [`phase2-spec.md`](./phase2-spec.md)): `@eristack` imports verified against built dist, money and decimals are strings, app-supplied ids `text` and generated PKs uuid v7, idempotency + outbox for side effects, the 409 envelope, no git writes by Grok. Express + Drizzle first; Nest, Prisma and tenancy variants are covered by the pairwise set (phase 2 run 13).

## Run 14: accounting

`module-accounting`: `@eristack/business/financial-ledger` on `hash-chained-ledger` (Drizzle store), chart of accounts as app tables, posting from a published document (invoice) as a balanced two-leg entry per currency, fiscal calendar period check (`assertPeriodOpen`) before posting, `verify()` endpoint. Cell: create invoice, publish, post, balance equals, chain verifies; closed period rejects.

## Run 15: inventory and costing

`module-inventory`: `@eristack/business/stock-movement` and `@eristack/business/valuations` with the `costing` follow-up (fifo, lifo, fefo, hifo, lofo, movingAverage, weightedAverage, standardCost). Receipts and issues documents, lot ids, valuation endpoint. One cell per costing method class that differs (fifo, movingAverage, standardCost minimum; the rest in the pairwise set). Assert quantities and values as strings and the dual hash chains verify.

## Run 16: payments

`module-payments`: `@eristack/payments/payment-manager` with the stub driver (no network), idempotent create, webhook handling, settlement against documents. Relies on `@eristack/business/outstanding` once extracted (backlog `tiga-library-extractions`; until then compute outstanding in domain with `Money`). Cell: pay a two-currency invoice partially then fully, replay is idempotent, over-settlement rejected.

## Run 17: messaging and files

`module-messaging` (`@eristack/messaging/comms` + `email-template`, sends via outbox, stub vendor driver) and `module-files` (`@eristack/files/file-manager`, `pdf-render` stub driver, `spreadsheet-render` CSV). Cells: a document publish enqueues an email in the outbox and delivers once on replay; a printed PDF and a CSV export download with correct content types.

## Run 18: module combinations

Pairwise set over modules (documents + any two of the others) and the option set from phase 2, nightly.

## Order

14, 15, 16/17 in parallel (different layers), 18 last. Merge order: resolver and `decisions.yaml` edits last; expect conflicts in `matrix.answers.json`, `matrix.test.ts`, docs offered table and README, resolved by union.
