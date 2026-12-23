# @eristack/business

## 0.1.3

### Patch Changes

- 9310751: Make caller-chosen `hcl_entries.id`, `qups_pricing_profiles.id`, and `val_cost_layers.id` opaque text keys on every dialect, and give `val_cost_layers` a primary key with a required unit cost. This is a breaking type change for Postgres databases that still store those columns as `uuid`; migrate with the SQL in the hash-chained-ledger, QUPS, and valuations upgrade notes.
- 0fea92a: Make `doc_number_formats.id` an opaque text key on every dialect. This is a breaking type change for Postgres databases that still store the column as `uuid`; migrate with the SQL in [Upgrading format ids](https://github.com/eristack/business-libs/blob/main/packages/groups/business/docs/doc-number/stores.md#upgrading-format-ids).

## 0.1.2

### Patch Changes

- a455416: Make doc-number Drizzle sequence allocation atomic via upsert-increment; raise hash-chained-ledger sequence contention retries for concurrent SQLite appends.
- 401ec6f: Add Prisma persistence adapters (`/prisma` subpaths) for doc-number, hash-chained-ledger, financial-ledger, stock-movement, valuations, and QUPS — schema fragments and stores matching existing Drizzle tables.
- 15b8c18: Prisma Postgres parity: `BigInt` epoch fields in doc-number/qups fragments; ledger append no longer retries after a successful insert when snapshot upsert races; Prisma snapshot `upsert`.
- f1e388a: Migrate doc-number, hash-chained-ledger, qups catalog/side tables, and valuations cost layers to `@eristack/schema` with committed generated Drizzle/Prisma artifacts and provider-specific Prisma fragments.
- 3c36260: Prisma stores align with Drizzle SQLite physical layout (date `DateTime` ms, ISO/text columns byte-identical). Sequence ids default to `generatePrismaEntityId` (UUID v7). Cross-ORM SQLite tests assert port parity and raw column types both ways per area.
- 61c5552: The `hash-chained-ledger/testing` helpers no longer depend on the private `@internal/test-harness` package (removed from peerDependencies).
- 84dfc4f: Peer ranges accept NestJS 12, Drizzle ORM 0.45 and better-sqlite3 12/13 (verified against the monorepo dev versions).

## 0.1.1

### Patch Changes

- 027e9d5: Remove temporary qups and hash-chained-ledger `backseat` subpath exports (adapters on `@eristack/backseat/modules/*`).
- 8c7a726: Remove the temporary `doc-number/backseat` subpaths and the `@eristack/backseat` peer.
- a953d8f: Export `normalizeScope` from `@eristack/business/doc-number` so the backseat adapter can use the public subpath.
- 21f4aa1: Initial group package consolidating qups, tax, rounding-policy, doc-number, doc-transitions, hash-chained-ledger, financial-ledger, stock-movement, valuations, and opinion.

Initial group package consolidating former `@eristack/qups`, `@eristack/doc-number`, and related capability/service packages.
