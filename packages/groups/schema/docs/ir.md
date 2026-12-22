---
title: Table IR
description: JSON-serialisable intermediate representation consumed by generators
---

# Table IR

`normalizeTable(def)` and `normalizeTableSet(def)` return plain objects suitable for `JSON.stringify`.

## Version

`schemaVersion: 1` on `TableIR` and `TableSetIR`. Foreign keys, `entries`, `where` and `naming.mode: "fixed"` are additive and omitted when unused, so IR and generated output of FK-free tables are unchanged.

## `TableIR`

| Field | Meaning |
|-------|---------|
| `name` | Resolved SQL table name |
| `description?` | Table doc string |
| `columns` | **Declaration order** — each `ColumnIR` |
| `primaryKey` | Property names forming the SQL PK (empty when none) |
| `prismaIdentifier` | Property names for Prisma `@@id` when SQL has no PK; `null` when `primaryKey` is non-empty |
| `indexes` | Resolved `IndexIR` list |
| `foreignKeys?` | Resolved `ForeignKeyIR` list; omitted when the table has none |

### `ColumnIR`

`propertyName`, `sqlName`, `kind`, `nullable`, `unique`, `primaryKey`, optional `maxLength`, `mode`, `default`, `description`, `tsType` (json `.$type<…>` text), `mysqlFsp` (optional MySQL datetime fractional seconds), optional `origin` (`{ kind: "instant" \| "wall", logicalName }` when the column was expanded from `instant()` / `wall()`).

`instant()` and `wall()` are builder kinds only. `normalizeTable` writes the two physical columns into `columns`; generators never see `instant` / `wall` as `ColumnIR.kind`.

### `IndexIR`

`name`, `columns` (property names of the column entries), `unique`. Only indexes that are not plain ascending columns also carry `entries` (ordered `{ column, order?: "desc" }` or `{ expression }`) and `where` (partial predicate, `{property}` placeholders).

### `ForeignKeyIR`

`name` (explicit or the `drizzle-kit` default; filled by `resolveRelations`), `explicitName?`, `columns`, `references { area?, table, columns }` (`table` is the target table-set key; `area` only for cross-set targets), `onDelete?`, `onUpdate?` (omitted for `no action`), optional Prisma naming hints `field` / `back`.

`normalizeTableSet` resolves foreign keys inside one set; `resolveRelations(sets)` resolves a whole config (cross-set targets, names, every validation rule). `runGenerate`, `runCheck` and `parity` call it for you.

## `TableSetIR`

`area`, `naming` (`prefix` or `tableName` mode with defaults, or `fixed`), `tables` map of `TableIR`.

## `describeTable(ir)`

Returns a multi-line human summary (also for CLI/docs).

Generators **must not** read field builders at runtime — only `TableIR`.