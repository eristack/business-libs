---
name: tenancy-core
description: >
  @eristack/runtime/tenancy schema-per-tenant isolation: parseTenantKey, DEFAULT_RESERVED_TENANT_LABELS,
  createTenantRuntime (get/provision/reset/remove/migrateAll/evict/closeAll), createTenantResolver,
  fromHost, fromHeader, fromSignedHeader, signTenantHeaders, runWithTenant, currentTenant, requireTenant,
  createMemoryTenantStore, mapTenantError. Use when separating data per client, workspace, or subdomain.
  Postgres schema per tenant — not row-level tenant_id. Queries stay unqualified.
metadata:
  author: eristack
  version: "0.1"
  type: core
  library: "@eristack/runtime/tenancy"
sources:
  - packages/groups/runtime/docs/tenancy/index.md
  - packages/groups/runtime/docs/tenancy/getting-started.md
---

# @eristack/runtime/tenancy (core)

Each tenant gets its own storage handle. The runtime caches active handles (`maxActive` default 20, `idleMs` default 60_000). `migrateOnFirstUse` defaults to true.

```ts
import {
  createTenantResolver,
  createTenantRuntime,
  fromHost,
  parseTenantKey,
  runWithTenant,
  type TenantStorage,
  type TenantStore,
} from "@eristack/runtime/tenancy";

declare const storage: TenantStorage<{ db: unknown }>;
declare const store: TenantStore;

const runtime = createTenantRuntime({
  store,
  storage,
  build: (handle, key) => ({ db: handle.db, key }),
});

const resolver = createTenantResolver([fromHost({ baseDomain: "example.com" })]);
const key = parseTenantKey("acme");
await runtime.provision({ key: "acme", name: "Acme" });
const ctx = await runtime.get(key);
runWithTenant(key, () => ctx.key);
```

Production store: `createDrizzleTenantStore` from `#tenancy-adapters`. `createMemoryTenantStore` is for tests.

## Keys

`parseTenantKey`: `^[a-z][a-z0-9-]{1,30}$`, no `--`, no trailing hyphen, not `admin` / `www` / `api` / `app`. Throws `TenantKeyError` (400).

## Resolvers

- `fromHost({ baseDomain, reserved? })` — `{tenant}.{baseDomain}`; nested labels and reserved names → `null`.
- `fromSignedHeader({ secret, maxSkewMs?, now? })` — `x-eristack-tenant` + `x-eristack-tenant-sig` (`{tsMs}.{hmac}`). Default skew 300_000 ms.
- `fromHeader({ name, allowInProduction? })` — throws in production unless `allowInProduction` is true.
- `createTenantResolver(sources, { fallback? })` — first non-null source wins.

Behind the gateway, use only `fromSignedHeader`. Direct `*.vercel.app` calls cannot pick a tenant.

## Ambient context

HTTP adapters call `runWithTenant`. Inside a request: `currentTenant()` / `requireTenant()`. Logger fills `tenantId` and idempotency fills `scope.tenantId` from that store when unset.

## Runtime rules

- `get` — 404 if missing/`deleting`, 423 if `suspended`, 409 if `provisioning`.
- `provision` — parse key, lock, create, migrate, `build`, optional seed, mark `active`. Second call on an active key returns the row and skips seed.
- `migrateAll` — every `active` tenant; throws `AggregateError` on failure.
- `closeAll` then storage `dispose` on shutdown.

## Errors (`mapTenantError`)

`INVALID_TENANT_KEY` 400 · `TENANT_MISSING` 400 · `TENANT_NOT_FOUND` 404 · `TENANT_BUSY` 409 · `TENANT_SUSPENDED` 423.

## Do not

- Add `tenant_id` filters as the isolation mechanism.
- Pass an unparsed host label into SQL.
- Trust `fromHeader` in production.
- Use the memory store as the production registry.
