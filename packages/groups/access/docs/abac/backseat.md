---
title: Backseat adapter
description: Package-unique defaults — full guide is ai-knowledge upgrading §3
---

> **Deprecated path.** `@eristack/access/abac/backseat` moves to `@eristack/backseat/modules/abac` with the group migration; it keeps working until then.

# Backseat adapter

**Canonical guide:** [Upgrading §3 Backseat](/docs/ai-knowledge/upgrading) · `@eristack/ai-knowledge#upgrading-eristack`.

| This package | Value |
| --- | --- |
| Imports | `@eristack/access/abac/backseat`, `@eristack/access/abac/backseat/store` |
| Factories | `createBackseatAbacContext()` / `createIndexedDbAbacContext({ dbName })` — policies registered in code |
| Register | `registerAbacBackseat(api, { abac, basePath? })` |
| Default `basePath` | `/abac` |

