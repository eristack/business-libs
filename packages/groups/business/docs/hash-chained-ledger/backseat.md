---
title: Backseat adapter
description: Package-unique defaults — full guide is ai-knowledge upgrading §3
---

> **Deprecated path.** `@eristack/business/hash-chained-ledger/backseat` moves to `@eristack/backseat/modules/hash-chained-ledger` with the group migration; it keeps working until then.

# Backseat adapter

**Canonical guide:** [Upgrading §3 Backseat](/docs/ai-knowledge/upgrading) · `@eristack/ai-knowledge#upgrading-eristack`.

| This package | Value |
| --- | --- |
| Imports | `@eristack/business/hash-chained-ledger/backseat`, `@eristack/business/hash-chained-ledger/backseat/store` |
| Factories | `createBackseatHashChainedLedgerStores()` / `createIndexedDbHashChainedLedgerStores({ dbName })` |
| Register | `registerHashChainedLedgerBackseat(api, { ledger?, basePath? })` |
| Default `basePath` | `/ledger` |
| Collections | `hashChainedLedger.entries` |

