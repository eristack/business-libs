# @eristack/schema

## 0.1.2

### Patch Changes

- 18ab7e1: Add `instant()` and `wall()` field kinds that expand to the same timestamp column pairs as `@eristack/primitives/timestamp`.

## 0.1.1

### Patch Changes

- 83d396a: Foreign keys and richer indexes: `.references()` and table-level `foreignKeys` (cascade, set null, restrict, set default; composite, self and cross-set targets), `fixedNames` table sets for app-owned tables, and expression, descending and partial indexes. Drizzle emits `.references()` / `foreignKey()` with `refs` for cross-set keys; Prisma emits `@relation` with back-relations and explicit actions. Parity compares foreign keys on Postgres and SQLite, `describe` lists them, and a config now resolves all its outputs together. FK-free output is unchanged.

## 0.1.0

### Minor Changes

- 09f51e7: Initial release: dependency-free table/field model, database annotations, typed Drizzle and Prisma generators, and Postgres parity checks.

### Patch Changes

- 3c36260: Default generated id columns to inline UUID v7 (Drizzle) and `@default(uuid(7))` (Prisma). SQLite Prisma fragments mirror Drizzle physical storage (ISO timestamps as `String`, date/epoch-ms as `DateTime` stored as unix ms). Add `compareSqliteInterop` and `eristack-schema parity --sqlite`.
