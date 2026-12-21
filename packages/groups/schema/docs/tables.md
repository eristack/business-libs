---
title: Tables
description: defineTable, defineTableSet, composite keys, and indexes
---

# Tables

## `defineTable`

```ts
defineTable({
  name: "doc_number_sequences", // or "{prefix}_records"
  columns: { /* field builders */ },
  primaryKey?: ["colA", "colB"], // composite — exclusive with .primaryKey() on columns
  noPrimaryKey?: true, // SQL has no PK; requires prismaIdentifier
  prismaIdentifier?: ["colA", "colB"], // Prisma @@id only when noPrimaryKey
  indexes?: [{ name: "…", columns: ["colA"], unique?: true }],
  description?: "…",
});
```

Every table **must** have a primary key (column-level `.primaryKey()` or `primaryKey: string[]`), unless `noPrimaryKey: true` with a required `prismaIdentifier` for Prisma-only identifiers (columns must exist and be non-nullable). Nullable PK / identifier columns are rejected.

Index and table names may use `{prefix}` or `{table}` templates (resolved in `normalizeTableSet` / `normalizeTable` options).

## `defineTableSet`

Factory-style families mirror `createXTables(dialect, prefix)`:

```ts
defineTableSet({
  area: "jwt-auth",
  tableNameParam: { default: "jwt_auth_refresh_tokens" },
  tables: {
    refreshTokens: defineTable({ name: "{table}", columns: { … } }),
  },
});
```

Exactly **one** naming mode per set:

- `prefix: { param, default }` — tables use `{prefix}` in names/indexes
- `tableNameParam: { default }` — single-table factories use `{table}`

## Inference

- `InferRow<T>` — selected row shape
- `InferInsert<T>` — `id()`, defaulted, and nullable columns optional on insert
- `InferTableSet<T>` — per-table `row` / `insert` for a set definition