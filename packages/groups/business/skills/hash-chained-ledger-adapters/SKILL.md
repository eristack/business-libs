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

Fragments: `@eristack/business/hash-chained-ledger/prisma/schema.postgresql.prisma` / `schema.sqlite.prisma` (`hcl_*` default prefix). SQLite: ISO text columns match Drizzle bytes; entry ids UUID v7.

