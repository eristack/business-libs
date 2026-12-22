---
title: Overview
description: Schema-per-tenant isolation for Eristack apps — parse a tenant key from the host or a signed header, open that tenant's Postgres schema, and keep queries unchanged so a missed WHERE cannot leak another tenant's rows.
---

# @eristack/runtime/tenancy

`@eristack/runtime/tenancy` isolates each client's data in its **own Postgres schema**. The runtime resolves a tenant key, opens a pool whose `search_path` is that schema, and hands your app a context built from the handle. Application SQL stays unqualified (`select … from items`). A forgotten `WHERE tenant_id = …` cannot read another tenant, because the other tenant's tables are not on this connection.

This is **not** row-level tenancy. Tables do not carry a `tenant_id` column for isolation. Cross-tenant reporting is out of scope.

Public URLs look like `{tenant}.{domain}/{app}/…` — for example `acme.example.com/mes/orders`. The gateway (`./vercel`) strips the app prefix and signs the tenant onto the upstream request.

## Subpaths

| Subpath | Purpose |
| --- | --- |
| `@eristack/runtime/tenancy` | Keys, errors, resolvers, signed headers, ambient context, memory store, `createTenantRuntime` |
| `@eristack/runtime/tenancy/drizzle` | Postgres schema-per-tenant, SQLite file/memory, migration guard, registry table and store |
| `@eristack/runtime/tenancy/express` | `tenancyMiddleware`, `tenantCtx`, `tenantErrorHandler` |
| `@eristack/runtime/tenancy/nest` | `TenancyModule`, `TenancyInterceptor`, `Tenant` / `TenantCtx`, `TenantExceptionFilter` |
| `@eristack/runtime/tenancy/vercel` | `createTenantGateway` — host routing, app prefix, signed tenant headers |
| `@eristack/runtime/tenancy/testing` | `createTestTenancy` — in-memory SQLite per tenant for application tests |
| `@eristack/runtime/tenancy/zod` | `tenantKeySchema`, `tenantStatusSchema`, `tenantRecordSchema`, `provisionTenantInputSchema` |

## Tenant keys

`parseTenantKey` accepts `^[a-z][a-z0-9-]{1,30}$` (2–31 characters), rejects `--` and a trailing hyphen, and rejects the reserved labels `admin`, `www`, `api`, and `app` (`DEFAULT_RESERVED_TENANT_LABELS`). Pass `{ reserved }` to replace that list.

## Errors

`mapTenantError` turns these into `{ status, body: { error, message, tenant? } }`:

| Error | Code | Status |
| --- | --- | --- |
| `TenantKeyError` | `INVALID_TENANT_KEY` | 400 |
| `TenantMissingError` | `TENANT_MISSING` | 400 |
| `TenantNotFoundError` | `TENANT_NOT_FOUND` | 404 |
| `TenantBusyError` | `TENANT_BUSY` | 409 |
| `TenantSuspendedError` | `TENANT_SUSPENDED` | 423 |

`get` also throws `TenantNotFoundError` when the registry row is missing or `deleting`, and `TenantBusyError` while status is `provisioning`.

## Next

- [Getting started](./getting-started.md) — registry, runtime, Express order, provisioning, JWT audience, migrations, tests
- [Drizzle](./drizzle.md) — schema naming, `search_path`, SQLite, pools, limits
- [HTTP](./http.md) — Express and Nest adapters
- [Vercel](./vercel.md) — gateway project and deploy checklist
