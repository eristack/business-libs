# @eristack/schema

## 0.1.0

### Minor Changes

- 09f51e7: Initial release: dependency-free table/field model, database annotations, typed Drizzle and Prisma generators, and Postgres parity checks.

### Patch Changes

- 3c36260: Default generated id columns to inline UUID v7 (Drizzle) and `@default(uuid(7))` (Prisma). SQLite Prisma fragments mirror Drizzle physical storage (ISO timestamps as `String`, date/epoch-ms as `DateTime` stored as unix ms). Add `compareSqliteInterop` and `eristack-schema parity --sqlite`.
