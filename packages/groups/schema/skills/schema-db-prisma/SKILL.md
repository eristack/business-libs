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

Import `defineTable`, `text`, `int`, `timestamp` from `@eristack/schema/db` alongside `defineTableSet`.

## Providers

- `postgresql` — native `@db.Uuid`, `@db.JsonB`, `@db.Timestamptz(6)` where needed.
- `sqlite` — `BigInt` for `timestamp` `date`/`epoch-ms`; `DateTime` for `iso`; `Json` for JSON columns.

MySQL Prisma provider is intentionally unsupported. Custom table prefixes are not reflected in Prisma fragment text (use default-prefix IR).