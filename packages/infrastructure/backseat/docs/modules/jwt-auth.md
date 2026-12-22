---
title: Backseat adapter
description: Package-unique defaults — full guide is ai-knowledge upgrading §3
---

# Backseat adapter

**Canonical guide:** [Upgrading §3 Backseat](/docs/ai-knowledge/upgrading) · `@eristack/ai-knowledge#upgrading-eristack`.

| This package | Value |
| --- | --- |
| Imports | `@eristack/backseat/modules/jwt-auth`, `@eristack/backseat/modules/jwt-auth/store` |
| Factories | `createBackseatJwtAuthStores()` / `createIndexedDbJwtAuthStores({ dbName })` |
| Register | `registerJwtAuthBackseat(api, RestAuthConfig & { basePath?, paths? })` |
| Default `basePath` | `/auth` |
| Collections | `jwtAuth.credentials`, `jwtAuth.refreshTokens` |
| `POST …/issue` | **Off by default.** Signs a token for ANY subject. Enable only with `enableIssue: true` and `authorizeIssue`. |

```ts
registerJwtAuthBackseat(api, {
  jwtAuth,
  basePath: "/auth",
  enableIssue: true,
  authorizeIssue: (req) => req.headers.get("x-service-key") === "dev-service-key",
});
```

**Horizon A → B:** same paths as Express — see [Dual-target auth client](/docs/access/jwt-auth/dual-target).

