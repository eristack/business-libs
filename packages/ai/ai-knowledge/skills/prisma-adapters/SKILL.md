---
name: prisma-adapters
description: >
  Eristack Drizzle + Prisma sibling stores: provider-aware schema.postgresql/sqlite.prisma
  fragments from @eristack/schema, eristack-prisma schema sync, Postgres native @db parity
  (CI), SQLite test-only timestamp caveat, one migrator per database.
metadata:
  author: eristack
  version: "0.1"
  type: core
  library: "@eristack/ai-knowledge"
sources:
  - packages/ai/ai-knowledge/knowledge/prisma-adapters.md
---

# Prisma adapters

Load `knowledge/prisma-adapters.md` when wiring `@eristack/*/prisma` stores.

1. **Drizzle default** for production Postgres; Prisma is a first-class sibling, not a different schema.
2. `schema sync … --provider postgresql|sqlite` — never assume a single portable String-only fragment on Postgres.
3. **SQLite** — tests/local only; do not rely on cross-ORM timestamp bytes.
4. `openPrisma` once; `createPrisma*Store(structural client)`; `runInTransaction` for multi-row writes.