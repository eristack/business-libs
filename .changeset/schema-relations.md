---
"@eristack/schema": patch
---

Foreign keys and richer indexes: `.references()` and table-level `foreignKeys` (cascade, set null, restrict, set default; composite, self and cross-set targets), `fixedNames` table sets for app-owned tables, and expression, descending and partial indexes. Drizzle emits `.references()` / `foreignKey()` with `refs` for cross-set keys; Prisma emits `@relation` with back-relations and explicit actions. Parity compares foreign keys on Postgres and SQLite, `describe` lists them, and a config now resolves all its outputs together. FK-free output is unchanged.
