---
title: Backseat adapter
description: Package-unique defaults — full guide is ai-knowledge upgrading §3
---

> **Deprecated path.** `@eristack/backseat/modules/data-grid` moves to `@eristack/backseat/modules/data-grid` with the group migration; it keeps working until then.

# Backseat adapter

**Canonical guide:** [Upgrading §3 Backseat](/docs/ai-knowledge/upgrading) · `@eristack/ai-knowledge#upgrading-eristack`.

| This package | Value |
| --- | --- |
| Imports | `@eristack/backseat/modules/data-grid`, `@eristack/backseat/modules/data-grid/store` |
| Factories | `createBackseatDataGridContext()` / `createIndexedDbDataGridContext({ dbName })` — **no grid store** |
| Register | `registerDataGridBackseatRoute` / `registerDataGridBackseat({ routes })` — you supply list loaders |

