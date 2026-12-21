---
title: Prisma adapters (Eristack pattern)
description: How every @eristack package ships a Drizzle + Prisma persistence sibling on the same tables
---

# Prisma adapters

Every `@eristack` package that exposes `@eristack/<pkg>/<area>/drizzle` also ships `@eristack/<pkg>/<area>/prisma` with the same store port and `@@map` / `@map` table and column names. Definitions come from `@eristack/schema` (`schema/*.schema.ts` → generated fragments). **Production default is Drizzle**; choose Prisma when the app already centers on `PrismaClient`.

## ORM and database rules

| Topic | Rule |
| --- | --- |
| Production | Postgres + **one** ORM’s migrator per database |
| Cross-ORM on Postgres | Verified by `eristack-schema parity` — Prisma **postgresql** fragments use native `@db.*` matching Drizzle Postgres DDL (`Uuid`, `Timestamptz`, `JsonB`, …) |
| SQLite | Tests and local runs only; Prisma `DateTime` may not match Drizzle integer/text timestamp storage — do not assume mixed-writer parity |
| MySQL | Drizzle supported in generators; **Prisma MySQL fragments are not shipped** |
| Writes | Do not alternate ORMs on the same tables without understanding store boundaries (`Date`, `Json`, `bigint`) |

Postgres `openPrisma` forces session `timezone=UTC` (adapter timestamptz hazard on offset hosts).

## App responsibilities

1. Generate a Prisma client (`provider = "prisma-client"`, schema folder, `prisma.config.ts`).
2. `eristack-prisma schema sync` with `--provider postgresql` or `sqlite` — copies `schema.postgresql.prisma` / `schema.sqlite.prisma` (or resolves `schema.prisma` to the provider variant).
3. `openPrisma({ PrismaClient })` once at the composition root.
4. `createPrisma…Store(prisma)` — libraries use structural `PrismaClientLike`, never your generated client import.

## Fragment contract

- Models prefixed with `Eristack…`; `@@map` / `@map` match generated Drizzle names.
- Fragments are model-only (no `generator` / `datasource`).
- Scalar foreign keys only; apps add `@relation` in owned schema files.
- Exports: `./<area>/prisma/schema.postgresql.prisma` and `./<area>/prisma/schema.sqlite.prisma`.

## Atomicity

Multi-step adapter operations use `runInTransaction` from `@eristack/prisma`. Map Prisma errors with `isUniqueViolation`, `isRecordNotFound`, and `isForeignKeyViolation` at HTTP boundaries.

## Tests

`@internal/test-harness` `createPrismaSqliteTestClient({ fragments })` generates a client, applies DDL via `migrate diff`, and exercises stores without publishing app clients from packages.

Guide: `#schema-first-tables` · skill `@eristack/prisma#prisma-core` · recipe `prisma-orm-first-persistence`.