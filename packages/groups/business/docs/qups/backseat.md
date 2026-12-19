---
title: Backseat adapter
description: Package-unique defaults — full guide is ai-knowledge upgrading §3
---

> **Deprecated path.** `@eristack/business/qups/backseat` moves to `@eristack/backseat/modules/qups` with the group migration; it keeps working until then.


# Backseat adapter

**Canonical guide:** [Upgrading §3 Backseat](/docs/ai-knowledge/upgrading) · `@eristack/ai-knowledge#upgrading-eristack`.

| This package | Value |
| --- | --- |
| Imports | `@eristack/business/qups/backseat`, `@eristack/business/qups/backseat/store` |
| Factories | `createBackseatQupsStores()` / `createIndexedDbQupsStores({ dbName })` |
| Register | `registerQupsBackseat(api, CreateQupsOptions & { qups?, basePath? })` |
| Default `basePath` | `/qups` |
| Collections | `qups.profiles`, `qups.lines` |

