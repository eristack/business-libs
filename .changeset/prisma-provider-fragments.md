---
"@eristack/prisma": patch
---

Provider-aware Prisma fragment resolution (`schema.prisma` → `schema.postgresql.prisma` / `schema.sqlite.prisma`), `--provider` on `eristack-prisma schema sync`, and Postgres `openPrisma` default session `timezone=UTC` for `@prisma/adapter-pg`.