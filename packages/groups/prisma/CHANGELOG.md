# @eristack/prisma

## 0.1.0

### Minor Changes

- 1d374b9: Initial release: `openPrisma`, schema fragment composer (`@eristack/prisma/schema`), `eristack-prisma` CLI, transaction and Prisma error helpers.

### Patch Changes

- 0ae4e6e: Provider-aware Prisma fragment resolution (`schema.prisma` → `schema.postgresql.prisma` / `schema.sqlite.prisma`), `--provider` on `eristack-prisma schema sync`, and Postgres `openPrisma` default session `timezone=UTC` for `@prisma/adapter-pg`.
- 3c36260: SQLite adapter uses `timestampFormat: "unixepoch-ms"` so Prisma and Drizzle can share one database file. Add timestamp codec helpers for ISO columns.
