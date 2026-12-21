---
title: Adapters
description: Drizzle tables and store — the production default
sidebar_position: 5
---

# Adapters

## Drizzle (default)

```ts
import { createHashChainedLedger } from "@eristack/business/hash-chained-ledger";
import {
  createDrizzleLedgerStore,
  createHashChainedLedgerTables,
} from "@eristack/business/hash-chained-ledger/drizzle";

const tables = createHashChainedLedgerTables("pgsql", "hcl");
// optional second arg = table name prefix (default "hcl")

const ledger = createHashChainedLedger({
  store: createDrizzleLedgerStore({ db, tables }),
});
```

### Tables

| Table | Purpose |
| --- | --- |
| `{prefix}_entries` | Append-only rows; **UNIQUE** `(chain_id, sequence)` and `(chain_id, idempotency_key)` |
| `{prefix}_snapshots` | Tip balance per chain |

`createHashChainedLedger().append()` retries on sequence UNIQUE conflicts (concurrent writers). App owns migrations — add `{prefix}_entries_chain_seq_uq` when upgrading existing DBs. Prefer **Postgres (`pgsql`)** on Vercel.

### Store contract

Implement `LedgerEntryStore` if you need Redis/etc. Drizzle is the supported
path. Do **not** default to `createMemoryLedgerStore`.

## Prisma (ORM-first)

Definitions: `packages/groups/business/schema/hash-chained-ledger.schema.ts` → `eristack-schema generate` (committed `tables.generated.ts`).

Fragments: `@eristack/business/hash-chained-ledger/prisma/schema.postgresql.prisma` / `schema.sqlite.prisma` (`hcl_entries`, `hcl_snapshots`).

1. `eristack-prisma schema sync @eristack/business/hash-chained-ledger/prisma/schema.postgresql.prisma --provider postgresql`
2. `prisma generate`
3. Wire at the app composition root:

```ts
import { createHashChainedLedger } from "@eristack/business/hash-chained-ledger";
import { createPrismaLedgerStore } from "@eristack/business/hash-chained-ledger/prisma";

const ledger = createHashChainedLedger({
  store: createPrismaLedgerStore(prisma),
});
```

Table names match the Drizzle factory default prefix `hcl`. Custom Drizzle prefixes require app-owned models or a forked fragment — Prisma publishes the default `hcl_*` names only. `occurred_at` / `updated_at` are stored as text (ISO strings) on all providers; Prisma passes port strings through without reformatting so SQLite bytes match Drizzle. New entry `id` columns default to UUID v7. `append()` still retries on `P2002` / UNIQUE sequence conflicts.

## Memory (tests only)

```ts
import { createMemoryLedgerStore } from "@eristack/business/hash-chained-ledger";
```

Use in Vitest. Never in the deployed app.

