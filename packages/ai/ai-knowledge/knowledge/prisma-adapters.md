---
title: Prisma adapters (Eristack pattern)
description: How every @eristack package ships a Drizzle + Prisma persistence sibling on the same tables
---

# Prisma adapters

Every `@eristack` package that exposes `@eristack/<pkg>/<area>/drizzle` also ships `@eristack/<pkg>/<area>/prisma` with the same store port and physical table and column names. Native Postgres column types differ (Prisma fragments stay portable: uuid/timestamptz/jsonb are plain String/Int), so use one ORM per database and let Prisma migrate create its tables.

## App responsibilities

1. Generate a Prisma client (`provider = "prisma-client"`, schema folder, `prisma.config.ts`).
2. `eristack-prisma schema sync` (or `composePrismaSchema`) to copy published `schema.prisma` fragments.
3. `openPrisma({ PrismaClient })` once at the composition root.
4. `createPrisma…Store(prisma)` injects adapters — libraries never import the app client.

## Fragment contract

- Models prefixed with `Eristack…`; `@@map` / `@map` match Drizzle `create*Tables` names.
- Fragments contain models/enums only — no generator or datasource.
- Scalar foreign keys only in fragments; apps add `@relation` in owned schema files.

## Atomicity

Multi-step adapter operations use `runInTransaction` from `@eristack/prisma`. Map Prisma errors with `isUniqueViolation`, `isRecordNotFound`, and `isForeignKeyViolation` at HTTP boundaries.

## Tests

`@internal/test-harness` `createPrismaSqliteTestClient({ fragments })` generates a client, applies DDL via `migrate diff`, and exercises stores without publishing app clients from packages.

Pilot reference: `@eristack/runtime/epoch/prisma` (`epoch_counters` table parity with Drizzle).