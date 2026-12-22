---
name: schema-db-prisma
description: >
  @eristack/schema/db/prisma — generatePrismaFragment from TableIR/TableSetIR to provider-aware
  Prisma model fragments (postgresql/sqlite), golden fixtures, prisma validate, Postgres DDL parity.
metadata:
  author: eristack
  version: "0.1"
  type: core
  library: "@eristack/schema"
sources:
  - packages/groups/schema/docs/prisma-generator.md
---

# @eristack/schema Prisma generator

## Generate a fragment

```ts
import { defineTableSet, normalizeTableSet } from "@eristack/schema/db";
import { generatePrismaFragment } from "@eristack/schema/db/prisma";

const set = normalizeTableSet(
  defineTableSet({
    area: "epoch",
    prefix: { param: "prefix", default: "" },
    tables: {
      counters: defineTable({
        name: "epoch_counters",
        columns: {
          scope: text({ maxLength: 255 }).primaryKey(),
          value: int().default(0),
          updatedAt: timestamp({ mode: "iso" }).nullable(),
          posted: instant("posted"),
        },
      }),
    },
  }),
);

const fragment = generatePrismaFragment(set, {
  provider: "postgresql",
  modelNames: { counters: "EristackEpochCounter" },
});
```

Import `defineTable`, `text`, `int`, `timestamp`, `instant` from `@eristack/schema/db` alongside `defineTableSet`.

## Relations

Foreign keys emit `@relation(fields, references, onDelete, onUpdate, map)` plus a back-relation on the target model. Actions are always explicit (Prisma's defaults differ from Drizzle's `no action`); `map:` is Postgres-only (SQLite has no named foreign keys). Pass `relations: buildPrismaRelationContext([{ set, modelNames }, …])` when a set references another set, so back-relations land on models in other fragments (`generate` does this per config). Expression and partial indexes become a `// eristack:` comment; `desc` becomes `col(sort: Desc)`. Field/relation naming and overrides: `docs/prisma-generator.md`.

## Providers

- `postgresql` — native `@db.Uuid`, `@db.JsonB`, `@db.Timestamptz(6)` where needed.
- `sqlite` — `DateTime` for every timestamp mode; `Json` for JSON columns (no `BigInt` for timestamps).

MySQL Prisma provider is intentionally unsupported. Custom table prefixes are not reflected in Prisma fragment text (use default-prefix IR).