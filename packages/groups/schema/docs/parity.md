---
title: Postgres parity
description: Compare Prisma migrate-diff DDL vs Drizzle drizzle-kit DDL on a live database
---

# Parity

## SQLite interop (`compareSqliteInterop`)

For each table in a schema config, `compareSqliteInterop` creates a SQLite database from **Drizzle** DDL, writes a sample row via Drizzle and reads via Prisma (and the reverse), then repeats with **Prisma** `migrate diff` DDL. It compares `typeof` and normalised raw column values (ms integers, ISO text, JSON parse-equality, bool `0`/`1`, bigint, uuid text).

```bash
pnpm exec eristack-schema parity --sqlite --cwd packages/groups/runtime
```

Foreign keys are compared per table from `PRAGMA foreign_key_list` on both databases (columns, target, update/delete actions). Foreign-key enforcement is switched off for the sample rows, which have no parents. `compareSqliteInterop` takes the same `siblings` option as the Postgres check.

Requires `better-sqlite3`, `@prisma/adapter-better-sqlite3`, `@prisma/client`, `prisma`, and `drizzle-kit` installed in the project (optional peers or dev tools). No database server.

```ts
import { compareSqliteInterop } from "@eristack/schema/db/parity";
```

# Postgres parity

`@eristack/schema/db/parity` compares **physical Postgres schema** produced by:

1. **Prisma** — `prisma migrate diff --from-empty --to-schema <composed dir> --script` on a fragment plus base `generator`/`datasource` stubs (no `db push`, no `migrate reset`, no `--accept-data-loss`).
2. **Drizzle** — typed tables generated from the same TableIR, then `drizzleDdl` via `drizzle-kit`.

Each side applies to its own throwaway schema on the URL you provide; schemas are dropped afterward (including on failure).

## API

```ts
import { comparePostgresSchemas } from "@eristack/schema/db/parity";

const report = await comparePostgresSchemas({
  url: process.env.DATABASE_URL!,
  tables: tableSetIr,
  idColumn: { module: "…", name: "entityIdColumn" },
  knownDifferences: [{ table: "legacy_table", reason: "documented exception" }],
});

if (!report.ok) {
  console.error(report.differences);
}
for (const note of report.notes) {
  console.info(note);
}
```

Compared per table (unless whitelisted): `information_schema` columns (`name`, `data_type`, `udt_name`, nullable, `character_maximum_length`, `datetime_precision`), primary key column order, unique constraints and non-unique indexes (by column set).

Foreign keys are compared by name and definition (`pg_get_constraintdef`, schema qualifiers stripped) on both sides, so a differing `onDelete` / `onUpdate`, target or column fails. Expression and partial indexes cannot exist in Prisma: they are excluded from the Prisma-vs-Drizzle index comparison, **must** exist on the Drizzle side by name (a missing one is a difference), and are listed in `report.notes`.

Tables with cross-set foreign keys need the other sets: resolve the config with `resolveRelations` and pass `siblings: [{ set, modelNames? }]` (the CLI does this). Siblings are created on both sides but only `tables` is compared.

Optional peers: `pg`, `prisma` CLI (located from the package / workspace `node_modules/.bin`).

## `noPrimaryKey` tables

When TableIR has `noPrimaryKey: true`, Drizzle DDL has no SQL primary key but Prisma emits `@@id` from `prismaIdentifier`. Parity treats the PK mismatch as expected and adds an informational `report.notes` entry instead of failing.

## Known differences

Pass `knownDifferences: [{ table, reason }]` in `eristack-schema.config` (or to `comparePostgresSchemas`) to skip entire tables with other documented DDL gaps. Each entry requires a `reason` string for reviewers.

## CI service example

```yaml
services:
  postgres:
    image: postgres:16
    env:
      POSTGRES_DB: eristack_prisma_pg
      POSTGRES_HOST_AUTH_METHOD: trust
    ports:
      - 5432:5432

env:
  ERISTACK_PRISMA_TEST_PG_URL: postgres://localhost:5432/eristack_prisma_pg
  TZ: UTC

steps:
  - run: pnpm --filter @eristack/schema test
  - run: pnpm exec eristack-schema parity --url "$ERISTACK_PRISMA_TEST_PG_URL" --cwd path/to/package
```

Use `eristack-schema parity` or call `comparePostgresSchemas` directly in package tests (`skipIf` when the URL is unset).