---
title: "@eristack/runtime"
description: Group package for HTTP and service runtime — consume by subpath only.
---

# @eristack/runtime

Eleven members, one install. Import by subpath; there is no root export.

| Subpath | Purpose |
| --- | --- |
| `@eristack/runtime/store` | Document store contract (ports, errors, filters, drizzle/express adapters) |
| `@eristack/runtime/rest` | Declarative route tables + Express/Nest |
| `@eristack/runtime/logger` | JSON-lines logging + middleware |
| `@eristack/runtime/vercel-adapters` | Vercel Node handler export |
| `@eristack/runtime/health` | Liveness/readiness registry |
| `@eristack/runtime/idempotency` | HTTP idempotency guard |
| `@eristack/runtime/outbox` | Transactional outbox enqueue |
| `@eristack/runtime/rate-limit` | In-process rate limiter |
| `@eristack/runtime/epoch` | Epoch cache versioning |
| `@eristack/runtime/data-grid` | List/filter/sort/page grids |
| `@eristack/runtime/tenancy` | Schema-per-tenant isolation, runtime, HTTP adapters, gateway |

Data-grid and epoch backseat adapters are on `@eristack/backseat/modules/*`.

## Member docs

- [REST](./rest/index.md) · [Logger](./logger/index.md) · [Vercel](./vercel-adapters/index.md)
- [Health](./health/index.md) · [Idempotency](./idempotency/index.md) · [Outbox](./outbox/index.md)
- [Rate limit](./rate-limit/index.md) · [Epoch](./epoch/index.md) · [Data grid](./data-grid/index.md)
- [Tenancy](./tenancy/index.md)

## Skills

```bash
pnpm dlx @tanstack/intent@latest load @eristack/runtime#rest-core
pnpm dlx @tanstack/intent@latest load @eristack/runtime#data-grid-adapters
```