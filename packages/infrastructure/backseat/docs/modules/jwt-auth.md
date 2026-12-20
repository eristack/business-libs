---
title: Backseat adapter
description: Package-unique defaults — full guide is ai-knowledge upgrading §3
---

> **Deprecated path.** `@eristack/backseat/modules/jwt-auth` moves to `@eristack/backseat/modules/jwt-auth` with the group migration; it keeps working until then.

# Backseat adapter

**Canonical guide:** [Upgrading §3 Backseat](/docs/ai-knowledge/upgrading) · `@eristack/ai-knowledge#upgrading-eristack`.

| This package | Value |
| --- | --- |
| Imports | `@eristack/backseat/modules/jwt-auth`, `@eristack/backseat/modules/jwt-auth/store` |
| Factories | `createBackseatJwtAuthStores()` / `createIndexedDbJwtAuthStores({ dbName })` |
| Register | `registerJwtAuthBackseat(api, RestAuthConfig & { basePath?, paths? })` |
| Default `basePath` | `/auth` |
| Collections | `jwtAuth.credentials`, `jwtAuth.refreshTokens` |

**Horizon A → B:** same paths as Express — see [Dual-target auth client](/docs/access/jwt-auth/dual-target).

