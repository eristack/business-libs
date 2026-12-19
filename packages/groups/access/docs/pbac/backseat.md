---
title: Backseat adapter
description: Package-unique defaults — full guide is ai-knowledge upgrading §3
---

> **Deprecated path.** `@eristack/access/pbac/backseat` moves to `@eristack/backseat/modules/pbac` with the group migration; it keeps working until then.

# Backseat adapter

**Canonical guide:** [Upgrading §3 Backseat](/docs/ai-knowledge/upgrading) · `@eristack/ai-knowledge#upgrading-eristack`.

| This package | Value |
| --- | --- |
| Imports | `@eristack/access/pbac/backseat`, `@eristack/access/pbac/backseat/store` |
| Factories | `createBackseatPbacContext()` / `createIndexedDbPbacContext({ dbName })` |
| Register | `registerPbacBackseat(api, { pbac, basePath? })` |
| Default `basePath` | `/pbac` |

