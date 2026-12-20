---
title: Schema fragments
description: Contract for published prisma/*.prisma assets — naming, collisions, and composition
---

# Schema fragments

Each `@eristack` package with a Prisma adapter ships:

1. `./<area>/prisma` — `createPrisma…Store(prisma)` in `dist/`.
2. `./<area>/prisma/schema.prisma` — model-only fragment (no `generator` / `datasource`).

## Naming

- Prisma models use an `Eristack` prefix (e.g. `EristackEpochCounter`).
- `@@map` / `@map` match the Drizzle adapter table and column names exactly so one database works with either ORM.
- Fragments use scalar ids only — no relations to app-owned models. Document `@relation` in app schema when needed.

## Composition

`composePrismaSchema` (or `eristack-prisma schema sync`) copies fragments into the app schema folder with managed headers, then reports:

- duplicate `model` names
- duplicate `@@map` table names across fragments and app files

Resolve collisions before `prisma generate`.

## Dialect-neutral types

Prefer portable Prisma field types. If a native `@db.*` attribute is required, document the constraint on the adapter page.