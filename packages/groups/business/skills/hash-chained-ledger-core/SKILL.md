---
name: hash-chained-ledger-core
description: >
  Pure @eristack/business/hash-chained-ledger: createHashChainedLedger with Drizzle store
  by default, append/snapshot/verify, balance equation, SHA-256 chain. Memory
  store is unit tests only.
metadata:
  type: core
  library: "@eristack/business/hash-chained-ledger"
sources:
  - "eristack/business-libs:packages/service/hash-chained-ledger/docs/getting-started.md"
---

# Hash-chained ledger core

```ts
const tables = createHashChainedLedgerTables("pgsql");
const ledger = createHashChainedLedger({
  store: createDrizzleLedgerStore({ db, tables }),
});
await ledger.append({ chainId, openingBalance: "0", inAmount: "10", entryType, entryTypeId });
await ledger.verify(chainId);
```

Do **not** default to `createMemoryLedgerStore` in apps (Vercel-unsafe).

## Testing / tamper recipes

```ts
import { setupHclSqlite, tamperHclClosingBalance } from "@eristack/business/hash-chained-ledger/testing";

const { sqlite, ledger } = setupHclSqlite();
const chainId = "demo";
await ledger.append({ chainId, openingBalance: "0", inAmount: "10", entryType: "test", entryTypeId: "e1" });
tamperHclClosingBalance(sqlite, chainId, 0, "999"); // verify must fail
```

Batch appends should share one DB transaction in production — see [hashing.md](../../docs/hash-chained-ledger/hashing.md) § batch semantics.

## Entry ids

`append({ id })` takes an optional opaque string key: non-empty, trimmed, at most 64 characters. Omit `id` to keep the generated value (`idFactory`, default UUID v7). Invalid ids throw `LedgerEntryIdInvalidError` (`LEDGER_ENTRY_ID_INVALID`).

## Upgrading ledger entry ids

`hcl_entries.id` (and the same column on financial-ledger / stock-movement prefixes) is an opaque text key on every dialect (max 64). Postgres databases created from the earlier schema-first tables still have `id` as `uuid`. Convert in place:

```sql
ALTER TABLE hcl_entries
  ALTER COLUMN id TYPE text USING id::text;
```

If the table already used text ids, confirm `id` is `text` and skip the `ALTER`. Full notes: package doc `docs/hash-chained-ledger/adapters.md` § Upgrading ledger entry ids.

