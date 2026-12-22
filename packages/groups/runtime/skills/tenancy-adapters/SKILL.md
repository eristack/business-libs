---
name: tenancy-adapters
description: >
  @eristack/runtime/tenancy adapters: drizzle pgSchemaPerTenant, sqliteFilePerTenant,
  sqliteMemoryPerTenant, ensureTenancyRegistry, createDrizzleTenantStore, assertMigrationsAreTenantSafe;
  express tenancyMiddleware, tenantCtx, tenantErrorHandler; nest TenancyModule, TenancyInterceptor,
  Tenant, TenantCtx, TenantExceptionFilter; vercel createTenantGateway; testing createTestTenancy;
  zod tenantKeySchema, tenantRecordSchema, provisionTenantInputSchema. Wire schema-per-tenant
  Postgres, HTTP, the Vercel gateway, tests, and request validation.
metadata:
  author: eristack
  version: "0.1"
  type: adapter
  library: "@eristack/runtime/tenancy"
sources:
  - packages/groups/runtime/docs/tenancy/drizzle.md
  - packages/groups/runtime/docs/tenancy/http.md
  - packages/groups/runtime/docs/tenancy/vercel.md
---

# @eristack/runtime/tenancy adapters

## Drizzle

```ts
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { createTenantRuntime } from "@eristack/runtime/tenancy";
import {
  createDrizzleTenantStore,
  ensureTenancyRegistry,
  pgSchemaPerTenant,
} from "@eristack/runtime/tenancy/drizzle";

const url = process.env.DATABASE_URL!;
const db = drizzle(new Pool({ connectionString: url }));
await ensureTenancyRegistry(db, "pgsql");
const storage = pgSchemaPerTenant({ url, migrationsFolder: "./drizzle/tenant" });
const runtime = createTenantRuntime({
  store: createDrizzleTenantStore({ dialect: "pgsql", db }),
  storage,
  build: (handle, key) => ({ db: handle.db, key }),
});
await runtime.closeAll();
await storage.dispose();
```

`schemaFor`: `t_` + key, hyphens → underscores. Pool `search_path` is that schema. Use the **direct** Postgres URL. Budget: `instances × (maxActive × poolMax + controlPoolMax + lockPoolMax)`. SQLite: `sqliteFilePerTenant` / `sqliteMemoryPerTenant` (`dispose()`).

## Express

```ts
import express from "express";
import {
  createTenantResolver,
  createTenantRuntime,
  fromHost,
  type TenantStorage,
  type TenantStore,
} from "@eristack/runtime/tenancy";
import {
  tenancyMiddleware,
  tenantCtx,
  tenantErrorHandler,
} from "@eristack/runtime/tenancy/express";

declare const storage: TenantStorage<{ db: unknown }>;
declare const store: TenantStore;
const runtime = createTenantRuntime({
  store,
  storage,
  build: (handle, key) => ({ db: handle.db, key }),
});
const resolver = createTenantResolver([fromHost({ baseDomain: "example.com" })]);
const app = express();
app.use(tenancyMiddleware({ resolver, runtime }));
app.get("/who", (req, res) => {
  res.json({ tenant: tenantCtx<{ key: string }>(req).key });
});
app.use(tenantErrorHandler());
```

Tenancy before the request logger and idempotency; `tenantErrorHandler` last. `optional: true` for routes without a tenant.

## Nest

```ts
import { Module } from "@nestjs/common";
import { APP_FILTER, APP_INTERCEPTOR } from "@nestjs/core";
import {
  createTenantResolver,
  createTenantRuntime,
  fromSignedHeader,
  type TenantStorage,
  type TenantStore,
} from "@eristack/runtime/tenancy";
import {
  TenancyInterceptor,
  TenancyModule,
  TenantExceptionFilter,
} from "@eristack/runtime/tenancy/nest";

declare const storage: TenantStorage<{ db: unknown }>;
declare const store: TenantStore;
const runtime = createTenantRuntime({
  store,
  storage,
  build: (handle, key) => ({ db: handle.db, key }),
});
const resolver = createTenantResolver([
  fromSignedHeader({ secret: "gateway-secret" }),
]);

@Module({
  imports: [TenancyModule.forRoot({ resolver, runtime })],
  providers: [
    { provide: APP_INTERCEPTOR, useClass: TenancyInterceptor },
    { provide: APP_FILTER, useClass: TenantExceptionFilter },
  ],
})
export class AppModule {}
```

`forRoot` does not bind interceptors globally. Register `TenancyInterceptor` before the logger interceptor.

## Vercel

```ts
import { createTenantGateway } from "@eristack/runtime/tenancy/vercel";

export default createTenantGateway({
  baseDomain: "example.com",
  apps: { mes: "https://erista-mes.vercel.app" },
  secret: "gateway-secret",
});
```

Apps resolve with `fromSignedHeader`. Direct `*.vercel.app` calls cannot pick a tenant.

## Testing and zod

```ts
import { createTestTenancy } from "@eristack/runtime/tenancy/testing";
import { provisionTenantInputSchema, tenantKeySchema } from "@eristack/runtime/tenancy/zod";

const tenancy = createTestTenancy({
  migrationsFolder: "./drizzle/tenant",
  build: (handle, key) => ({ sqlite: handle.sqlite, key }),
});
await tenancy.tenant("acme");
tenancy.signedHeaders("acme", "test-secret");
await tenancy.close();
tenantKeySchema.parse("acme");
provisionTenantInputSchema.parse({ key: "acme", name: "Acme" });
```
