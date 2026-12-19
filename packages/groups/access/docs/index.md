---
title: "@eristack/access"
description: Group package for authN/authZ — consume by subpath only.
---

# @eristack/access

Six members, one install. Import by subpath; there is no root export.

| Subpath | Purpose |
| --- | --- |
| `@eristack/access/rbac` | Role-based permissions |
| `@eristack/access/abac` | Attribute-based policies |
| `@eristack/access/pbac` | Business/document policies |
| `@eristack/access/jwt-auth` | JWT login, refresh, adapters |
| `@eristack/access/oauth` | OAuth consumer + `./provider` |
| `@eristack/access/api-key` | Partner API key helpers |

Temporary `*/backseat` (+ `/store`) exports on rbac, abac, pbac, jwt-auth until `@eristack/backseat/modules/*` (Pending 4b).

## Member docs

- [RBAC](./rbac/index.md)
- [ABAC](./abac/index.md)
- [PBAC](./pbac/index.md)
- [JWT auth](./jwt-auth/index.md)
- [OAuth](./oauth/index.md)
- [API key](./api-key/index.md)

## Skills

```bash
pnpm dlx @tanstack/intent@latest load @eristack/access#rbac-core
pnpm dlx @tanstack/intent@latest load @eristack/access#jwt-auth-adapters
```
