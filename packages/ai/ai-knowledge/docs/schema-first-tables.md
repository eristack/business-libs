---
title: Schema-first tables
description: Define @eristack library tables once with schema IR, generate Drizzle and Prisma artifacts, check drift, and Postgres parity — when to hand-write instead.
---

# Schema-first tables (@eristack/schema)

Library SQL shapes are defined **once** in `packages/groups/<pkg>/schema/*.schema.ts`, then **generated** into committed Drizzle table modules and Prisma fragments. Apps still own domain tables, migrations, and which ORM boots the database.

Load: `@eristack/schema#schema-core` for the model · `@eristack/schema#schema-cli` for generate/check · `@eristack/ai-knowledge#drizzle-app-database` or `@eristack/prisma#prisma-core` for app boot · `#prisma-adapters` when wiring Prisma stores.

## Define once

- Use `defineTable` / `defineTableSet` from `@eristack/schema/db` (`id`, `text`, `int`, `bigint`, `bool`, `timestamp`, `json`, `decimal`, modifiers, indexes, composite keys). `instant("posted")` and `wall("due")` each write the two columns that `@eristack/primitives/timestamp` reads.
- Configure outputs in `eristack-schema.config.ts` (`defineSchemaConfig`): Drizzle `tables.generated.ts` path, Prisma `*.{provider}.prisma` with `postgresql` and/or `sqlite` (MySQL Drizzle only — **Prisma MySQL is unsupported**).
- Do **not** hand-edit `tables.generated.ts` or `prisma/*.prisma` — run generate and commit.

## Relational app tables (foreign keys, index shapes)

App-owned relational tables are defined in the same files — no hand-written Drizzle for tables with foreign keys.

- `defineTableSet({ area, fixedNames: true, tables })` for app-owned sets (literal table names; one factory per dialect returning every table).
- `id().references("partners.id", { onDelete: "cascade" })`, `.nullable().references("jobs.id", { onDelete: "set null" })` (self), `references("platform.users.id")` (another set in the **same** config, `fixedNames` on both), table-level `foreignKeys: [{ columns, references, onDelete?, onUpdate?, name? }]` for composite keys.
- Indexes: `{ column, order: "desc" }`, `{ expression: "lower({code})" }`, `where: "{archivedAt} is null"`.
- Drizzle output takes the referenced set as `refs`: `createPgsqlErpTables({ platform: createPgsqlPlatformTables() })`. Prisma output has `@relation` plus back-relations, explicit actions, and constraint names equal to `drizzle-kit`'s.
- Expression/partial indexes are Drizzle-only (Prisma gets a comment); MySQL throws instead of emitting them.
- Migrations are **not** generated here: run `drizzle-kit generate` on the generated Drizzle tables, or `prisma migrate` on the synced fragments. Pick one migrator per database.

## Generate and drift

```bash
pnpm exec eristack-schema generate --cwd packages/groups/<pkg>
pnpm exec eristack-schema check --workspace --root .
```

`check` fails when generated output differs from definitions (CI runs this via `pnpm check`). Package adapters re-export generated factories — public `create*Tables` names stay stable.

## Postgres parity (hard guarantee)

```bash
pnpm exec eristack-schema parity --url "$ERISTACK_PRISMA_TEST_PG_URL"
```

Compares Prisma migrate-diff DDL vs Drizzle kit DDL on a live Postgres database. **PostgreSQL** cross-ORM interoperability is what we verify in CI. **SQLite** is for tests and local runs; timestamp physical layout vs Drizzle is **not** guaranteed — pick **one migrator per database** and one ORM for writes in production.

## Prisma fragments

Published exports:

- `./<area>/prisma/schema.postgresql.prisma`
- `./<area>/prisma/schema.sqlite.prisma`

`eristack-prisma schema sync @eristack/…/prisma/schema.prisma --provider postgresql` resolves the provider variant. Postgres fragments use native `@db.*` (`Uuid`, `Timestamptz`, `JsonB`, …) aligned with Drizzle Postgres DDL; `openPrisma` on Postgres sets session `timezone=UTC`.

## When to hand-write (do not codegen)

Stay on hand-written Drizzle (and optional hand Prisma) when a table needs:

- Injected columns (`qupsLineColumns`, `moneyAmountColumn`, `entityIdColumn` helpers, `fileRefFieldLine`, valuations layer spreads).
- App-only domain tables (your ERP entities).
- Unsupported schema features (document the reason in the package). Foreign keys, composite keys, expression/desc/partial indexes are supported — do not hand-write for them.

## Do not reinvent

| Ask | Use |
| --- | --- |
| New library table in a migrated package | Add rows to `schema/*.schema.ts`, generate, re-export — not a new hand-written factory |
| App opens DB | `openDrizzle` or `openPrisma` once — not in table packages |
| ORM choice | Drizzle default for production; Prisma sibling stores on the **same** logical table names |
| List/filter columns | `@eristack/runtime/data-grid` — not custom SQL string builders |
| Money / timestamp columns in app tables | `@eristack/primitives/money` and `timestamp` adapter columns — not raw floats or `Date` in domain |

Recipe: `schema-first-table-definitions` · Prisma wiring: `prisma-orm-first-persistence` or `adopt-prisma-eristack-adapters`.
