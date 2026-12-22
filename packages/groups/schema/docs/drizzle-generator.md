---
title: Drizzle generator
description: generateDrizzleModule and drizzleDdl — IR to committed Drizzle table factories
---

# Drizzle generator (`@eristack/schema/db/drizzle`)

`generateDrizzleModule(input, options?)` turns `TableSetIR` or `TableIR[]` into **one TypeScript module** (dialect-specific `createPgsql…` / `createMysql…` / `createSqlite…` builders and `ReturnType` aliases). No dispatch wrappers — package factories stay thin re-exports.

`drizzleDdl(tables, dialect)` runs `drizzle-kit/api` migration SQL (same normalisation as baseline capture).

## Options

| Option | Default |
|--------|---------|
| `dialects` | `pgsql`, `mysql`, `sqlite` |
| `idColumn` | *(unset)* — inline RFC 9562 UUID v7 helper (`__eristackGenerateUuidV7`, once per module) with `.$defaultFn(() => __eristackGenerateUuidV7())` per dialect |
| `header` | Generated-by banner |
| `exportPrefix` | `""` |

## Relations and index shapes

- A foreign key on one column becomes `.references((): AnyPgColumn => jobs.id, { onDelete })` (`AnyMySqlColumn` / `AnySQLiteColumn` per dialect); composite or explicitly named keys become `foreignKey({ columns, foreignColumns, name }).onDelete(…)` in the table's third argument. The constraint name is left to `drizzle-kit` unless you named it; the IR default equals Drizzle's default.
- `prefix` and `fixedNames` sets are one factory returning every table, so tables reference each other directly (any order, self-references included).
- A `fixedNames` set that references another set takes **`refs`**: `createPgsqlErpTables({ platform: createPgsqlPlatformTables() })`. The parameter type lists just the referenced columns, and refs must come from the same dialect — checked by the compiler.
- Foreign-key columns do not get the inline UUID v7 default (only keys and plain `id()` columns do).
- Indexes: `desc` is `t.col.desc()` on Postgres and a `sql` fragment on SQLite/MySQL; `expression` and `where` use drizzle `sql` templates (`import { sql } from "drizzle-orm"` is added). MySQL cannot generate expression or partial indexes and throws `MYSQL_EXPRESSION_INDEX_UNSUPPORTED` / `MYSQL_PARTIAL_INDEX_UNSUPPORTED` instead of emitting invalid DDL; restrict `dialects` for such sets.
- Composite primary keys and indexes can now coexist (previously the indexes were dropped).

## Physical mapping (summary)

| Kind | PostgreSQL | MySQL | SQLite |
|------|------------|-------|--------|
| `id` | uuid (default) or `entityIdColumn` → uuid | char(36) | text |
| `text` | text (varchar only for `currency` on `*_cost_layers`) | varchar(n) or text | text |
| `int` | integer | int | integer |
| `bigint` | bigint mode bigint | bigint mode bigint | integer (port `bigint`; JS safe range) |
| `bool` | boolean | boolean | integer mode boolean |
| `timestamp` date | timestamptz mode date | datetime mode date | integer mode timestamp_ms |
| `timestamp` iso | timestamptz mode string | datetime mode string (+ optional `mysqlFsp: 3`) | text |
| `timestamp` epoch-ms | timestamptz mode string | datetime mode string | integer mode timestamp_ms |
| `json` | jsonb `.$type<T>()` | json `.$type<T>()` | text mode json `.$type<T>()` |
| `instant()` (expanded) | timestamptz mode string + varchar(64) | datetime fsp 3 + varchar(64) | text + text |
| `wall()` (expanded) | text + varchar(64) | varchar(64) + varchar(64) | text + text |

`json({ tsType: "…" })` sets `ColumnIR.tsType` (default generated `$type<unknown>`).

Composite SQL keys: third-arg `primaryKey({ columns })` without per-column `.primaryKey()`.

Set `idColumn: { module: "@eristack/primitives/entity-id/drizzle", name: "entityIdColumn" }` when you want the shared `@eristack/primitives/entity-id` column helper instead of the inline v7 default (same v7 bytes at runtime).

## Typed stores

Generated columns keep **literal** Drizzle types (`$inferSelect` / `$inferInsert`). Golden tests assert DDL byte-match against hand-written factories; sample modules under `tests/generated-samples/` are checked each CI run (`UPDATE_SAMPLES=1` to refresh).

## Public API during migration

Hand-written `createXTables(dialect, …)` wrappers remain; generated modules expose dialect-prefixed builders only. Apps and stores import the same table types via thin re-exports.