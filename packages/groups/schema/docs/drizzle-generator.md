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

`json({ tsType: "…" })` sets `ColumnIR.tsType` (default generated `$type<unknown>`).

Composite SQL keys: third-arg `primaryKey({ columns })` without per-column `.primaryKey()`.

Set `idColumn: { module: "@eristack/primitives/entity-id/drizzle", name: "entityIdColumn" }` when you want the shared `@eristack/primitives/entity-id` column helper instead of the inline v7 default (same v7 bytes at runtime).

## Typed stores

Generated columns keep **literal** Drizzle types (`$inferSelect` / `$inferInsert`). Golden tests assert DDL byte-match against hand-written factories; sample modules under `tests/generated-samples/` are checked each CI run (`UPDATE_SAMPLES=1` to refresh).

## Public API during migration

Hand-written `createXTables(dialect, …)` wrappers remain; generated modules expose dialect-prefixed builders only. Apps and stores import the same table types via thin re-exports.