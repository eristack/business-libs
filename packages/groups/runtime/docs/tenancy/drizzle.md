---
title: Drizzle
description: Postgres schema-per-tenant storage, SQLite file and memory strategies, the tenancy registry table, advisory-lock pools, connection budget, and migration limits for @eristack/runtime/tenancy/drizzle.
---

# Drizzle storage

`@eristack/runtime/tenancy/drizzle` implements `TenantStorage` and the production `TenantStore`.

## Postgres schema per tenant

`pgSchemaPerTenant({ url, migrationsFolder, schemaPrefix?, poolMax?, controlPoolMax?, lockPoolMax?, applicationName? })` returns storage plus `schemaFor(key)` and `dispose()`.

- Default `schemaPrefix` is `t_`. `schemaFor("acme-co")` is `t_acme_co` (hyphens become underscores).
- `create` / `migrate` run `CREATE SCHEMA IF NOT EXISTS` with a quoted identifier.
- Each tenant pool is opened with startup option `-c search_path="<schema>"`, so unqualified SQL hits that schema.
- `migrate` writes the Drizzle journal to `__drizzle_migrations` **in the tenant schema** (`migrationsSchema: schema`).
- `drop` runs `DROP SCHEMA IF EXISTS … CASCADE`.
- `withLock` takes `pg_advisory_lock` on a dedicated lock pool.

`parseTenantKey` runs before any identifier is built. Schema names are quoted (`quoteIdent`). Raw keys never reach SQL.

### Migration guard

`assertMigrationsAreTenantSafe(migrationsFolder)` runs on first migrate. It throws `TenantMigrationError` (`TENANT_MIGRATION_UNSAFE`) when the folder is missing, has no `.sql` files, or a file contains a schema-qualified `public` reference (`public.items` or `"public"."items"`). A column named `is_public` is allowed.

If a generated migration is flagged, edit the SQL so objects are unqualified (they land in the tenant schema via `search_path`). Do not point tenant migrations at `public`.

### Pools and connection budget

Defaults: `poolMax` 2, `controlPoolMax` 4, `lockPoolMax` 8. Locks use their own pool so concurrent lock holders cannot starve the control pool.

`createTenantRuntime` defaults: `maxActive` 20, `idleMs` 60_000.

Per instance, peak connections are:

```
maxActive × poolMax + controlPoolMax + lockPoolMax
```

Across a fleet:

```
instances × (maxActive × poolMax + controlPoolMax + lockPoolMax)
```

With defaults that is `instances × (20 × 2 + 4 + 8) = instances × 52`. Size `maxActive` and `poolMax` against the database `max_connections`.

### Limits

- Neon, PgBouncer, and other **transaction** poolers drop startup options, so `search_path` never sticks. Pass the **direct** Postgres URL to `pgSchemaPerTenant`.
- Extensions installed in `public` are not on the tenant `search_path` (the pool sets `search_path` to the tenant schema only). Tenant migrations cannot reference `public.` because of the guard.
- Cross-tenant reporting is out of scope. Each handle sees one schema.

## SQLite

`sqliteFilePerTenant({ dir, migrationsFolder })` stores `{dir}/{key}.sqlite` (plus WAL files). `drop` deletes those files.

`sqliteMemoryPerTenant({ migrationsFolder })` keeps one `:memory:` database per key. `close` is a no-op so LRU eviction does not wipe state. Call `dispose()` to close every database. This is the storage behind `createTestTenancy`.

Both strategies run `assertMigrationsAreTenantSafe` and serialize `withLock` per key in process.

## Registry

`ensureTenancyRegistry(db, dialect, prefix = "tenancy")` creates `{prefix}_tenants`:

| Column | Postgres | SQLite |
| --- | --- | --- |
| `key` | `text` PK | `text` PK |
| `name` | `text` | `text` |
| `status` | `text` | `text` |
| `created_at` / `updated_at` | `timestamptz` | `text` |
| `meta_json` | `text` | `text` |

`createDrizzleTenantStore({ dialect, db, prefix? })` implements `get` / `list` / `put` / `remove`. Records leave the store with ISO `createdAt` / `updatedAt` strings. `createTenancyTables(dialect, prefix?)` is the Drizzle table factory if you generate migrations yourself.

`createMemoryTenantStore` is for tests and local development only.
