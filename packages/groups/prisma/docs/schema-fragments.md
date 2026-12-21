---
title: Schema fragments
description: Contract for published prisma/*.prisma assets — naming, collisions, and composition
---

# Schema fragments

Each `@eristack` package with a Prisma adapter ships:

1. `./<area>/prisma` — `createPrisma…Store(prisma)` in `dist/`.
2. Provider fragments (preferred):
   - `./<area>/prisma/schema.postgresql.prisma`
   - `./<area>/prisma/schema.sqlite.prisma`
3. Legacy `./<area>/prisma/schema.prisma` — still resolved when a provider variant is not exported.

Fragments are model-only (no `generator` / `datasource`).

## Naming

- Prisma models use an `Eristack` prefix (e.g. `EristackEpochCounter`).
- `@@map` / `@map` match the Drizzle adapter table and column names exactly, so the logical shape is shared.
- **PostgreSQL** fragments use native scalars where Drizzle does: `String @db.Uuid`, `DateTime @db.Timestamptz(6)`, `Json @db.JsonB`. With the same `@map` names, a database created by Drizzle Postgres DDL is readable by Prisma stores for those columns when you use the **postgresql** fragment.
- **SQLite** fragments mirror Drizzle physical storage: `timestamp({ mode: "iso" })` → `String`; `date` / `epoch-ms` → `DateTime` with `unixepoch-ms` on `@prisma/adapter-better-sqlite3`. Run `eristack-schema parity --sqlite` per package config. Nullable JSON: stores use `DbNull` for SQL `NULL`.
- Fragments use scalar ids only — no relations to app-owned models. Document `@relation` in app schema when needed.

## Composition

`composePrismaSchema` (or `eristack-prisma schema sync`) copies fragments into the app schema folder with managed headers, then reports:

- duplicate `model` names
- duplicate `@@map` table names across fragments and app files

Pass **`provider`** (`postgresql` | `sqlite`) or set `APP_DB_DIALECT` / `DATABASE_URL` so `…/schema.prisma` specifiers resolve to `…/schema.<provider>.prisma` first, with fallback to plain `schema.prisma` when the variant is missing.

```bash
pnpm exec eristack-prisma schema sync \
  @eristack/runtime/epoch/prisma/schema.prisma \
  --out prisma/schema \
  --provider postgresql
```

Explicit specifiers such as `@eristack/runtime/epoch/prisma/schema.sqlite.prisma` work unchanged.

Resolve collisions before `prisma generate`.

## Types

Generated fragments from `@eristack/schema` are provider-aware. Timestamps are always Prisma `DateTime` (never `BigInt`) on both providers so stores stay provider-agnostic.