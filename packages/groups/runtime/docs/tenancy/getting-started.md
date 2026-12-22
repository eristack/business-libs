---
title: Getting started
description: Production path for schema-per-tenant apps — peers, registry table, createTenantRuntime with pgSchemaPerTenant, host and signed-header resolvers, Express middleware order, provisioning, JWT audience per tenant, migrateOnFirstUse versus migrateAll, and createTestTenancy.
---

# Getting started

## Install

```bash
pnpm add @eristack/runtime drizzle-orm pg
```

`pg` and `drizzle-orm` are peers of `@eristack/runtime/tenancy/drizzle`. SQLite tests also need `better-sqlite3`.

## 1. Registry table

The registry lives in the control database (`public` on Postgres). Create it once at boot:

```ts
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import {
  createDrizzleTenantStore,
  ensureTenancyRegistry,
} from "@eristack/runtime/tenancy/drizzle";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool);
await ensureTenancyRegistry(db, "pgsql");
const store = createDrizzleTenantStore({ dialect: "pgsql", db });
```

Default table name is `tenancy_tenants`. Pass a prefix as the third argument to `ensureTenancyRegistry` and as `prefix` on the store.

## 2. Runtime

```ts
import { createTenantRuntime } from "@eristack/runtime/tenancy";
import { pgSchemaPerTenant } from "@eristack/runtime/tenancy/drizzle";

const storage = pgSchemaPerTenant({
  url: process.env.DATABASE_URL!,
  migrationsFolder: "./drizzle/tenant",
});

export const runtime = createTenantRuntime({
  store,
  storage,
  build: (handle, key) => ({
    db: handle.db,
    pool: handle.pool,
    key,
  }),
});
```

`build` runs after connect (and after migrate when `migrateOnFirstUse` is true, the default). Return whatever request handlers need: Drizzle `db`, domain services, a per-tenant `createJwtAuth`.

On process shutdown call `runtime.closeAll()` and `storage.dispose()`.

## 3. Resolver

Dev and production on the real domain use the host. Behind the Vercel gateway, trust only the signed headers.

```ts
import {
  createTenantResolver,
  fromHost,
  fromSignedHeader,
} from "@eristack/runtime/tenancy";

const behindGateway = process.env.TENANT_GATEWAY_SECRET != null;

export const resolver = createTenantResolver(
  behindGateway
    ? [fromSignedHeader({ secret: process.env.TENANT_GATEWAY_SECRET! })]
    : [fromHost({ baseDomain: process.env.BASE_DOMAIN! })],
);
```

`fromHost({ baseDomain: "example.com" })` reads `acme.example.com` and returns `acme`. Nested labels and reserved names resolve to `null`. `fromHeader` is for local tools; it throws in production unless `allowInProduction` is true.

## 4. Express — middleware order

Tenancy must run **before** the request logger. `createLoggerMiddleware` writes `request.finish` on `res.finish`; that callback sees the ambient tenant only if tenancy already entered `runWithTenant`. Tenancy must also run before idempotency so `createIdempotencyGuard` can fill `scope.tenantId` from `currentTenant()`. Put `tenantErrorHandler` last among tenancy handlers.

```ts
import express from "express";
import { createIdempotencyGuard } from "@eristack/runtime/idempotency";
import { wrapIdempotentHandler } from "@eristack/runtime/idempotency/express";
import { createLoggerMiddleware } from "@eristack/runtime/logger/express";
import {
  tenancyMiddleware,
  tenantCtx,
  tenantErrorHandler,
} from "@eristack/runtime/tenancy/express";
import { runtime, resolver } from "./tenancy.js";

type Ctx = { db: unknown; key: string };

const app = express();
app.use(express.json());

// Creating a tenant is an operator action: put real authentication in front of this route.
app.post("/admin/tenants", async (req, res) => {
  const record = await runtime.provision({
    key: req.body.key,
    name: req.body.name,
    meta: req.body.meta,
  });
  res.status(201).json(record);
});

app.use(tenancyMiddleware({ resolver, runtime }));
app.use(createLoggerMiddleware());

app.get("/orders", (req, res) => {
  const ctx = tenantCtx<Ctx>(req);
  res.json({ tenant: ctx.key });
});

const guard = createIdempotencyGuard(/* IdempotencyStore */);

app.post(
  "/orders",
  wrapIdempotentHandler({ guard }, async (req) => {
    const ctx = tenantCtx<Ctx>(req);
    return { tenant: ctx.key, body: req.body };
  }),
);

app.use(tenantErrorHandler());
```

Mount control routes that have no tenant **before** `tenancyMiddleware`, or pass `optional: true` and handle a missing tenant in the route.

## 5. Provision and seed

`runtime.provision({ key, name, meta? }, seed?)` parses the key, creates storage, migrates, builds the context, runs `seed`, then marks the row `active`. A second `provision` of an already active key returns the existing record and does not re-run `seed`. Concurrent provision of the same key is serialized with `storage.withLock`.

`runtime.reset(key, seed?)` drops and recreates storage. `runtime.remove(key)` marks `deleting`, drops storage, and deletes the registry row.

## 6. Token binding

Issue and verify access tokens with one `createJwtAuth` per tenant and `audience` set to that tenant key. A token minted for `acme` then fails verification on `beta`, even if both tenants share the same `accessSecret`. Keep a map (or build the auth instance inside `build`) keyed by tenant.

```ts
import { createJwtAuth } from "@eristack/access/jwt-auth";
import { createMemoryRefreshTokenStore } from "@eristack/access/jwt-auth/testing";

const authByTenant = new Map<string, ReturnType<typeof createJwtAuth>>();

function jwtFor(tenantKey: string) {
  let auth = authByTenant.get(tenantKey);
  if (!auth) {
    auth = createJwtAuth({
      accessSecret: process.env.ACCESS_SECRET!,
      store: createMemoryRefreshTokenStore(),
      audience: tenantKey,
    });
    authByTenant.set(tenantKey, auth);
  }
  return auth;
}
```

Production stores come from `@eristack/access/jwt-auth/drizzle`. Credentials stay a child of each tenant's users.

## 7. Migrations

`migrateOnFirstUse` defaults to `true`: the first `get` of a tenant runs `storage.migrate` under the tenant lock. That is enough for a small deploy.

For a controlled release, set `migrateOnFirstUse: false` and run `runtime.migrateAll({ concurrency })` before the new version takes traffic. `migrateAll` migrates every `active` registry row and throws `AggregateError` if any tenant fails.

Point `migrationsFolder` at SQL that never schema-qualifies `public`. See [Drizzle](./drizzle.md).

## 8. Tests

```ts
import path from "node:path";
import { createTestTenancy } from "@eristack/runtime/tenancy/testing";

const tenancy = createTestTenancy({
  migrationsFolder: path.join(import.meta.dirname, "drizzle/tenant"),
  build: (handle, key) => ({ db: handle.db, sqlite: handle.sqlite, key }),
});

const acme = await tenancy.tenant("acme", async (ctx) => {
  ctx.sqlite.prepare("insert into items (id, label) values (?, ?)").run("1", "seed");
});
const headers = tenancy.signedHeaders("acme", "test-secret");
await tenancy.close();
```

`createTestTenancy` uses `createMemoryTenantStore` and `sqliteMemoryPerTenant`. `tenant(key, seed?)` provisions when the key is missing, then `runtime.get`. `close()` calls `runtime.closeAll()` and `storage.dispose()`.
