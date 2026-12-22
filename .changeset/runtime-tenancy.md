---
"@eristack/runtime": patch
---

Add `@eristack/runtime/tenancy`: one workspace per client on a Postgres schema per tenant (or SQLite file per tenant), so queries need no `tenant_id` filter. Core: tenant keys, host and signed-header resolvers, ambient tenant context, a registry and a cached tenant runtime with lazy per-tenant migration and provisioning. Adapters: `/drizzle`, `/express`, `/nest`, `/vercel` (gateway for `{tenant}.domain/{app}`), `/testing`, `/zod`. The logger and the idempotency guard now pick up the ambient tenant. New optional peers: `pg`, `better-sqlite3`.
