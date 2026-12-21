---
title: Table IR
description: JSON-serialisable intermediate representation consumed by generators
---

# Table IR

`normalizeTable(def)` and `normalizeTableSet(def)` return plain objects suitable for `JSON.stringify`.

## Version

`schemaVersion: 1` on `TableIR` and `TableSetIR`.

## `TableIR`

| Field | Meaning |
|-------|---------|
| `name` | Resolved SQL table name |
| `description?` | Table doc string |
| `columns` | **Declaration order** — each `ColumnIR` |
| `primaryKey` | Property names forming the SQL PK (empty when none) |
| `prismaIdentifier` | Property names for Prisma `@@id` when SQL has no PK; `null` when `primaryKey` is non-empty |
| `indexes` | Resolved `IndexIR` list |

### `ColumnIR`

`propertyName`, `sqlName`, `kind`, `nullable`, `unique`, `primaryKey`, optional `maxLength`, `mode`, `default`, `description`, `tsType` (json `.$type<…>` text), `mysqlFsp` (optional MySQL datetime fractional seconds).

### `IndexIR`

`name`, `columns` (property names), `unique`.

## `TableSetIR`

`area`, `naming` (`prefix` or `tableName` mode with defaults), `tables` map of `TableIR`.

## `describeTable(ir)`

Returns a multi-line human summary (also for CLI/docs).

Generators **must not** read field builders at runtime — only `TableIR`.