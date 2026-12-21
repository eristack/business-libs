---
title: Overview
description: Define database tables once and generate typed Drizzle tables and Prisma models with parity checks
---

# @eristack/schema

`@eristack/schema` is a **dependency-free** group package: you describe tables and columns in TypeScript, normalize to a stable JSON **TableIR**, then (in later releases) generate Drizzle/Prisma artifacts and run Postgres parity checks.

## Layers

| Subpath | Role |
|---------|------|
| `@eristack/schema` | Field builders (`id`, `text`, `timestamp`, …) and `FieldSpec` |
| `@eristack/schema/db` | `defineTable`, `defineTableSet`, `normalizeTable`, row/`insert` inference |
| `@eristack/schema/db/drizzle` | **Generators** (planned): committed Drizzle table modules |
| `@eristack/schema/db/prisma` | **Generators** (planned): Prisma fragment models |
| `@eristack/schema/db/parity` | **Live DB compare** (planned): Postgres CI parity |

## Roadmap (design intent only)

Later subpaths — documented upfront, not shipped in 0.1:

- `@eristack/schema/zod` — `FieldSpec` → Zod 4 wire validators
- `@eristack/schema/openapi` — component schemas from the same IR
- `@eristack/schema/form` — TanStack Form field defs from column ports
- `@eristack/schema/backseat` — Backseat collection manifests from `TableIR`

## Generators

Drizzle and Prisma **code generators** consume `TableIR` only. They emit fully typed, committed source (not runtime table builders). See `getting-started.md` and `planning/schema/plan.md` for the migration train.