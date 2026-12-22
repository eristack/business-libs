---
title: Getting started
description: Define tables, configure codegen, generate Drizzle and Prisma artifacts, and verify drift and parity
---

# Getting started

## 1. Define tables

```ts
import { defineTableSet, defineTable, id, text, int, timestamp, instant } from "@eristack/schema/db";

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
        posted: instant("posted"),
      },
    }),
  },
});
```

Save as `src/schema/widgets.schema.ts` and export `tables`.

## 2. Configure outputs

```ts
// eristack-schema.config.ts
import { defineSchemaConfig } from "@eristack/schema/db";

export default defineSchemaConfig({
  outputs: [
    {
      definition: "./src/schema/widgets.schema.ts",
      drizzle: {
        out: "./src/generated/drizzle/tables.generated.ts",
        idColumn: { module: "@eristack/primitives/entity-id/drizzle", name: "entityIdColumn" },
      },
      prisma: {
        out: "./prisma/widgets.{provider}.prisma",
        providers: ["postgresql", "sqlite"],
      },
    },
  ],
});
```

## 3. Generate

```bash
pnpm exec eristack-schema generate
```

Commit the generated Drizzle module and Prisma fragments.

## 4. Wire Drizzle in the app

```ts
import { createPgsqlWidgetsTables } from "./generated/drizzle/tables.generated.js";

export const widgetsTables = createPgsqlWidgetsTables();
```

Use the generated factories in your Drizzle `schema` object and migrations workflow as today.

## 5. Compose Prisma with `@eristack/prisma`

Sync fragments into the app schema directory:

```bash
pnpm exec eristack-prisma schema sync ./prisma/widgets.postgresql.prisma --out prisma/schema
```

Provider-specific fragments (`{provider}` in the config) pair with `eristack-prisma` `--provider` when you add per-provider layouts.

## 6. Drift and parity in CI

```bash
pnpm exec eristack-schema check
pnpm exec eristack-schema parity --url "$ERISTACK_PRISMA_TEST_PG_URL"
```

Monorepo drift sweep:

```bash
pnpm exec eristack-schema check --workspace --root .
```

See [CLI](./cli.md) and [parity](./parity.md) for flags and exit codes.

## 7. A relational app, end to end

Write the whole schema once, generate both ORMs, migrate with their own tools:

```ts
// src/schema/erp.schema.ts
export const tables = defineTableSet({
  area: "erp",
  fixedNames: true,
  tables: {
    partners: defineTable({ name: "partners", columns: { id: id().primaryKey(), name: text() } }),
    jobs: defineTable({
      name: "jobs",
      columns: {
        id: id().primaryKey(),
        partnerId: id().references("partners.id", { onDelete: "cascade" }),
        parentJobId: id().nullable().references("jobs.id", { onDelete: "set null" }),
      },
      indexes: [{ name: "jobs_created_desc_idx", columns: [{ column: "createdAt", order: "desc" }] }],
    }),
  },
});
```

```bash
pnpm exec eristack-schema generate        # Drizzle module + Prisma fragments, committed
pnpm exec drizzle-kit generate            # migrations from the generated Drizzle tables
# or: eristack-prisma schema sync … && prisma migrate dev   (Prisma as the migration source)
```

```ts
const { partners, jobs } = createPgsqlErpTables(); // pass { platform: createPgsqlPlatformTables() } when erp references another set
```

`eristack-schema generate` is the only step that reads the definitions; migrations stay `drizzle-kit`'s and Prisma's business. Foreign keys, index shapes and the Prisma fallbacks are in [model](./model.md).
