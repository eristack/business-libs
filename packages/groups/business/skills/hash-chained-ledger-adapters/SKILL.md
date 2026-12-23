---
name: hash-chained-ledger-adapters
description: >
  @eristack/business/hash-chained-ledger/drizzle: createHashChainedLedgerTables +
  createDrizzleLedgerStore. Use for durable chains on Postgres (Vercel).
metadata:
  type: adapter
  library: "@eristack/business/hash-chained-ledger"
sources:
  - packages/service/hash-chained-ledger/docs/adapters.md
---

# Hash-chained ledger adapters

```ts
const tables = createHashChainedLedgerTables("pgsql");
const store = createDrizzleLedgerStore({ db, tables });
```

Entries table ships **UNIQUE `(chain_id, sequence)`** — `append()` retries on contention. Migrate existing apps with `{prefix}_entries_chain_seq_uq`.

## Prisma

```ts
import { createPrismaLedgerStore } from "@eristack/business/hash-chained-ledger/prisma";

const store = createPrismaLedgerStore(prisma);
```

Definitions: `schema/hash-chained-ledger.schema.ts` → `eristack-schema generate`.

Fragments: `@eristack/business/hash-chained-ledger/prisma/schema.postgresql.prisma` / `schema.sqlite.prisma` (`hcl_*` default prefix). SQLite: ISO text columns match Drizzle bytes. Entry ids are opaque text keys on every dialect.

## Upgrading ledger entry ids

Postgres databases created from the earlier schema-first tables still have `{prefix}_entries.id` as `uuid`. Convert in place:

```sql
ALTER TABLE hcl_entries
  ALTER COLUMN id TYPE text USING id::text;

ALTER TABLE stock_entries
  ALTER COLUMN id TYPE text USING id::text;
```

If the table already used text ids, confirm `id` is `text` and skip the `ALTER`. Prisma Postgres fragments now emit `id String @id` with no `@db.Uuid`. Full notes: package doc `docs/hash-chained-ledger/adapters.md` § Upgrading ledger entry ids.

