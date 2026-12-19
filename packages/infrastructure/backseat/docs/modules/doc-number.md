---
title: Backseat adapter
description: Package-unique defaults — full guide is ai-knowledge upgrading §3
---

> **Canonical path.** `@eristack/backseat/modules/doc-number`.


# Backseat adapter

**Canonical guide:** [Upgrading §3 Backseat](/docs/ai-knowledge/upgrading) · `@eristack/ai-knowledge#upgrading-eristack`.

| This package | Value |
| --- | --- |
| Imports | `@eristack/backseat/modules/doc-number`, `@eristack/backseat/modules/doc-number/store` |
| Factories | `createBackseatDocNumberStores()` / `createIndexedDbDocNumberStores({ dbName })` |
| Register | `registerDocNumberBackseat(api, RestDocNumberConfig & { basePath?, paths? })` |
| Default `basePath` | `/doc-number` |
| Collections | `docNumber.formats`, `docNumber.sequences` |