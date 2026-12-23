# @eristack/runtime

## 0.1.4

### Patch Changes

- 9310751: Make `outbox_messages.id` an opaque text key on every dialect. This is a breaking type change for Postgres databases that still store the column as `uuid`; migrate with the SQL in [Upgrading outbox message ids](https://github.com/eristack/business-libs/blob/main/packages/groups/runtime/docs/outbox/getting-started.md#upgrading-outbox-message-ids).

## 0.1.3

### Patch Changes

- a0938f5: Add `@eristack/runtime/tenancy`: one workspace per client on a Postgres schema per tenant (or SQLite file per tenant), so queries need no `tenant_id` filter. Core: tenant keys, host and signed-header resolvers, ambient tenant context, a registry and a cached tenant runtime with lazy per-tenant migration and provisioning. Adapters: `/drizzle`, `/express`, `/nest`, `/vercel` (gateway for `{tenant}.domain/{app}`), `/testing`, `/zod`. The logger and the idempotency guard now pick up the ambient tenant. New optional peers: `pg`, `better-sqlite3`.

## 0.1.2

### Patch Changes

- 84dfc4f: Peer ranges accept NestJS 12, Drizzle ORM 0.45 and better-sqlite3 12/13 (verified against the monorepo dev versions).
- a455416: Fix Drizzle data-grid list SQL: honor embedded cursor `page` in `fromSearch`, and cast decimal/money columns for numeric filter/sort on SQLite/MySQL/Postgres.
- fb99027: Add optional `@eristack/runtime/data-grid/react-table` adapter for TanStack Table v9 server-driven lists (`useDataGridTable` + sort/page mappers).
- 401ec6f: Add Prisma adapters for idempotency, outbox, Backseat store, and data-grid list execution (schema fragments + stores; decimal fields use raw SQL CAST).
- 1d374b9: Add Prisma epoch adapter (`@eristack/runtime/epoch/prisma`) and published `epoch_counters` schema fragment matching Drizzle.
- 15b8c18: Qualify Postgres schema in data-grid Prisma raw decimal SQL via `current_schema()` so `$queryRawUnsafe` lists work outside `public`.
- 0ae4e6e: Migrate epoch, idempotency, outbox, and store Drizzle/Prisma table artifacts to `@eristack/schema` definitions with committed generated outputs and provider-specific Prisma fragments.
- 3c36260: Prisma idempotency, outbox, and epoch stores use `@eristack/prisma` timestamp helpers and optional `provider` for exact SQLite iso text parity with Drizzle; cross-ORM sqlite tests; docs/skills updated for shareable sqlite and UUID v7.

## 0.1.1

### Patch Changes

- 97978e5: Remove temporary data-grid and epoch `backseat` subpath exports (adapters on `@eristack/backseat/modules/*`).
- 0939c91: Host the backseat store contract (errors, filters, ports, adapters, client, drizzle, express, nest) under `@eristack/runtime/store`.
- b78ce37: Initial group package consolidating rest, logger, vercel-adapters, health, idempotency, outbox, rate-limit, epoch, and data-grid.

Initial group package consolidating rest, logger, vercel-adapters, health, idempotency, outbox, rate-limit, epoch, and data-grid.
