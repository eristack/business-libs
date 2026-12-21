---
title: Getting started
description: Define a table, normalize to TableIR, and inspect the result
---

# Getting started

```ts
import { defineTable, defineTableSet, id, int, text, timestamp, normalizeTable } from "@eristack/schema/db";

const widgets = defineTable({
  name: "widgets",
  columns: {
    id: id().primaryKey(),
    sku: text({ maxLength: 64 }).unique(),
    qty: int().default(0),
    archivedAt: timestamp({ mode: "date" }).nullable(),
  },
});

const ir = normalizeTable(widgets);
console.log(ir.name, ir.primaryKey, ir.columns.length);
```

Prefix-style library tables:

```ts
const idempotency = defineTableSet({
  area: "idempotency",
  prefix: { param: "prefix", default: "idempotency" },
  tables: {
    records: defineTable({
      name: "{prefix}_records",
      columns: {
        storageKey: text({ maxLength: 512 }).primaryKey(),
        state: text({ maxLength: 32 }),
        createdAt: timestamp({ mode: "iso" }),
        updatedAt: timestamp({ mode: "iso" }),
      },
    }),
  },
});
```

Import field builders from `@eristack/schema` when you only need the core model; use `@eristack/schema/db` for table definitions and IR.