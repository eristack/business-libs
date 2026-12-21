---
title: Define your tables once
description: How @eristack/schema turns one TypeScript table definition into typed Drizzle factories and Prisma fragments — with drift and Postgres parity checks.
date: 2026-12-21
author: Eristack
---

Every @eristack package that persists data used to hand-write Drizzle table factories and maintain a sibling Prisma fragment. The shapes stayed similar, but two authors meant drift — especially around UUID columns, timestamptz precision, and unique index names.

`@eristack/schema` fixes that at the source: you describe tables once, normalize to **TableIR**, and run generators that emit **committed** TypeScript and `.prisma` files.

## 1. Define tables in TypeScript

```ts
import { defineTableSet, defineTable, id, text, int, timestamp } from "@eristack/schema/db";

export const tables = defineTableSet({
  area: "widgets",
  tableNameParam: { default: "app_widgets" },
  tables: {
    catalog: defineTable({
      name: "app_widgets",
      columns: {
        id: id().primaryKey(),
        sku: text({ maxLength: 64 }).unique(),
        qty: int().default(0),
        archivedAt: timestamp({ mode: "iso" }).nullable(),
      },
    }),
  },
});
```

Field builders are dependency-free. They compile to IR only — no database connection at definition time.

## 2. Point codegen at Drizzle and Prisma outputs

```ts
// eristack-schema.config.ts
import { defineSchemaConfig } from "@eristack/schema/db";

export default defineSchemaConfig({
  outputs: [
    {
      definition: "./src/schema/widgets.schema.ts",
      drizzle: {
        out: "./src/generated/drizzle/tables.generated.ts",
        dialects: ["pgsql", "sqlite"],
      },
      prisma: {
        out: "./prisma/widgets.{provider}.prisma",
        providers: ["postgresql", "sqlite"],
      },
    },
  ],
});
```

**UUID v7** is the default primary key: Drizzle emits a zero-dependency inline generator; Prisma uses `@default(uuid(7))`. Pass `idColumn` in drizzle config only when you want `@eristack/primitives/entity-id` instead.

## 3. Generate and commit

```bash
pnpm exec eristack-schema generate
```

Drizzle output is dialect-specific (`createPgsql…`, `createMysql…`, `createSqlite…`) with literal column types your stores rely on. Prisma output is a model-only fragment per provider — `postgresql` and `sqlite` in v0.1. **MySQL Prisma is unsupported**; Drizzle still emits mysql DDL for apps that need it.

## 4. Choose your ORM at the app boundary

- **Drizzle (default in our docs):** import the generated factory into your app `schema.ts` and keep using `openDrizzle`.
- **Prisma:** sync fragments with `eristack-prisma schema sync`, generate the client, and wire `createPrisma*Store(prisma)` adapters. `@eristack/prisma` resolves `schema.prisma` imports to `schema.postgresql.prisma` or `schema.sqlite.prisma` per `--provider`.

You pick one migrator per database. **Postgres** parity is verified against a live URL. On **SQLite**, Drizzle and Prisma share one database file with identical physical storage (timestamps as ISO text or integer milliseconds exactly as Drizzle writes); apps wiring their own better-sqlite3 adapter must pass `timestampFormat: "unixepoch-ms"` — `openPrisma` does. Verify with `eristack-schema parity --sqlite`. **MySQL** is Drizzle-only.

## 5. Drift and parity in CI

```bash
pnpm exec eristack-schema check
pnpm exec eristack-schema parity --url "$ERISTACK_PRISMA_TEST_PG_URL"
pnpm exec eristack-schema parity --sqlite
```

`check` fails when generated files are stale. `parity` compares live Postgres DDL when a URL is present; `--sqlite` checks cross-ORM bytes locally. In the monorepo root, `pnpm exec eristack-schema check --workspace --root .` sweeps every package config.

## What stays hand-written

Primitives column helpers (money, timestamp wire codecs), injected QUPS line columns, and any table that needs a field kind the IR does not model yet — those remain explicit in app code and are listed in package docs.

Start with [getting started for @eristack/schema](/en/docs/schema/getting-started) and [@eristack/prisma](/en/docs/prisma/getting-started) on this site.