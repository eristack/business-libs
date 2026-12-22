---
title: HTTP
description: Express and Nest adapters for tenancy — middleware and interceptor wiring, mapTenantError status table, logger tenantId and idempotency scope from ambient context, and optional routes that run without a tenant.
---

# HTTP adapters

## Express

`@eristack/runtime/tenancy/express` exports:

| Export | Role |
| --- | --- |
| `tenancyMiddleware({ resolver, runtime, optional? })` | Resolve the tenant, `runtime.get`, set `req.tenant` and `req.tenantCtx`, run the rest of the request inside `runWithTenant` |
| `tenantCtx(req)` | Read `req.tenantCtx`; throws `TenantMissingError` if unset |
| `tenantErrorHandler({ onError? })` | Map tenant errors to JSON; other errors call `next(err)` |
| `TenantRequest<Ctx>` | `Request` plus optional `tenant` and `tenantCtx` |

When `optional` is not true and the resolver returns `null`, the middleware passes `TenantMissingError` to `next`. With `optional: true`, the request continues with no tenant — use that for health or control routes mounted on the same app.

Register tenancy before the request logger and before idempotent routes. Register `tenantErrorHandler` after routes.

## Nest

`@eristack/runtime/tenancy/nest` exports `TenancyModule.forRoot({ resolver, runtime, optional? })`, `TenancyInterceptor`, `TenantExceptionFilter`, `Tenant`, `TenantCtx`, and `TENANCY_OPTIONS`.

`forRoot` provides the interceptor and filter; it does not register them globally. Bind them in the application module:

```ts
import { Module } from "@nestjs/common";
import { APP_FILTER, APP_INTERCEPTOR } from "@nestjs/core";
import { LoggingInterceptor } from "@eristack/runtime/logger/nest";
import {
  TenancyInterceptor,
  TenancyModule,
  TenantExceptionFilter,
} from "@eristack/runtime/tenancy/nest";

@Module({
  imports: [TenancyModule.forRoot({ resolver, runtime })],
  providers: [
    { provide: APP_INTERCEPTOR, useClass: TenancyInterceptor },
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_FILTER, useClass: TenantExceptionFilter },
  ],
})
export class AppModule {}
```

Register `TenancyInterceptor` before `LoggingInterceptor` so `request.start` / `request.finish` run inside the tenant context. `@Tenant()` and `@TenantCtx()` read the request; both throw `TenantMissingError` when the tenant was not bound. Non-HTTP execution contexts skip tenancy.

`optional: true` lets a missing tenant continue; decorators still throw if the handler requires a tenant.

## Error mapping

`mapTenantError` (also used by `tenantErrorHandler` and `TenantExceptionFilter`):

| Condition | `error` | Status |
| --- | --- | --- |
| Invalid key | `INVALID_TENANT_KEY` | 400 |
| No tenant on the request or in ALS | `TENANT_MISSING` | 400 |
| Unknown or `deleting` | `TENANT_NOT_FOUND` | 404 |
| Status `provisioning` | `TENANT_BUSY` | 409 |
| Status `suspended` | `TENANT_SUSPENDED` | 423 |

Body shape: `{ error, message, tenant? }`. `tenant` is omitted for `TENANT_MISSING`.

## Logger and idempotency

`createLogger` copies `currentTenant()` into `context.tenantId` when the caller did not already set `tenantId`. That only works while the log call runs inside `runWithTenant`. Express `request.finish` fires on `res.finish`, after the middleware stack; if tenancy ran first, the finish line still sees the tenant.

`createIdempotencyGuard` fills `scope.tenantId` from `currentTenant()` when the scope omitted `tenantId`. Tenancy must wrap the idempotent handler, otherwise keys collide across tenants (`"_"` is the unscoped prefix).

## Optional routes

Control-plane routes (provision, list tenants) often have no tenant host. Either mount them before `tenancyMiddleware`, or set `optional: true` and skip `tenantCtx` on those handlers.
