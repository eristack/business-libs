---
title: Vercel gateway
description: Tenant gateway for Vercel — createTenantGateway options, host routing, reserved labels, app prefix stripping, signed tenant headers, Location rewriting, 502/504, app base paths, and the per-app deploy checklist.
---

# Vercel gateway

`createTenantGateway` is a `(request: Request) => Promise<Response>` handler for a **separate gateway project**. Tenant apps keep their own Vercel projects. The gateway is the only public host that knows `{tenant}.{baseDomain}`.

## Options

```ts
import { createTenantGateway } from "@eristack/runtime/tenancy/vercel";

export default createTenantGateway({
  baseDomain: "example.com",
  apps: {
    mes: "https://erista-mes.vercel.app",
    books: "https://erista-books.vercel.app",
  },
  landing: "https://erista-landing.vercel.app",
  reserved: { admin: "https://erista-admin.vercel.app" },
  secret: process.env.TENANT_GATEWAY_SECRET!,
  timeoutMs: 25_000,
});
```

| Option | Meaning |
| --- | --- |
| `baseDomain` | Apex after the tenant label (`example.com` for `acme.example.com`) |
| `apps` | App name → absolute `http(s)` upstream. Names match `^[a-z][a-z0-9-]{0,30}$` |
| `landing` | Optional upstream for `/` on a tenant host |
| `reserved` | Extra host labels forwarded with the full path and **no** tenant headers |
| `secret` | HMAC secret shared with each app's `fromSignedHeader` |
| `fetch` | Override `globalThis.fetch` |
| `now` | Clock for signatures |
| `timeoutMs` | Upstream timeout, default 25_000 |

Empty `secret`, invalid app names, and non-http(s) upstreams throw at construction.

## Behavior

| Case | Result |
| --- | --- |
| Host is not `{label}.{baseDomain}` (apex, other domain, nested label) | 404 `Not found` |
| Label is a default reserved name (`admin`, `www`, `api`, `app`) and not in `reserved` | 404 |
| Label is in `reserved` | Forward the full path; no `x-eristack-tenant*` headers |
| Tenant host, path `/` | Forward `/` to `landing` with signed tenant headers; 404 if `landing` is omitted |
| Tenant host, `/{app}` | **308** to `/{app}/` (query preserved) |
| Tenant host, `/{app}/…` | Strip `/{app}`, forward `…` to that app, set `x-forwarded-prefix: /{app}` |
| Unknown app or unsafe path (`..`, encoded slash) | 404 |
| Client `x-eristack-tenant*` headers | Stripped, then replaced with a fresh signature |
| `x-forwarded-host` / `x-forwarded-proto` | Set from the public host and proto (`x-forwarded-proto` only `http` or `https`) |
| Upstream `Location` whose origin is the upstream | Rewritten to the public tenant URL (plus app prefix when forwarding an app) |
| Relative `Location` | Left unchanged |
| Upstream fetch throws | 502 `{ "error": "UPSTREAM_UNREACHABLE" }` |
| Upstream exceeds `timeoutMs` | 504 `{ "error": "UPSTREAM_TIMEOUT" }` |

Apps resolve the tenant with `fromSignedHeader({ secret })`, not with `fromHost`. The upstream `Host` is the `*.vercel.app` name.

## Direct `*.vercel.app` calls

A request to `https://erista-mes.vercel.app/orders` has no tenant subdomain of `baseDomain` and no gateway signature. `fromHost` returns `null`. `fromSignedHeader` returns `null` without a valid `x-eristack-tenant-sig`. The app must not invent a tenant from a client-supplied header.

## App base path

The gateway strips `/{app}` before the upstream sees the path. The app still generates links under that prefix:

- Vite: `base: "/mes/"`. Read the router basepath from `import.meta.env.BASE_URL`.
- Next.js: `basePath: "/mes"`.

Without that, asset URLs and client routes miss the public prefix.

## Deploy checklist

1. One Vercel project per app, plus one gateway project.
2. Enable **Skip unaffected projects** on the monorepo so an app deploy does not rebuild the others.
3. Set each project's `ignoreCommand` so it builds only when that app (or the gateway) changed.
4. Point `apps` / `landing` / `reserved` at the app projects' production URLs.
5. Give every app the same `TENANT_GATEWAY_SECRET` as the gateway.
6. Raise `maxDuration` on **provisioning** routes (`runtime.provision` creates a schema and runs migrations). `defaultVercelDeployNotes.maxDurationSeconds` is 60; provisioning can need the project maximum.

The gateway **proxies** every request: tenant traffic flows through the gateway function (body size and duration limits apply). Vercel rewrites that send `{tenant}.{domain}` straight to an app project are an alternative this package does not implement.

## App side

```ts
import { createTenantResolver, fromSignedHeader } from "@eristack/runtime/tenancy";

export const resolver = createTenantResolver([
  fromSignedHeader({ secret: process.env.TENANT_GATEWAY_SECRET! }),
]);
```
