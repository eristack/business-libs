---
name: schema-cli
description: >
  eristack-schema CLI and config: defineSchemaConfig, generate/check workspace drift,
  describe definitions, Postgres parity — programmatic API on @eristack/schema/db.
metadata:
  author: eristack
  version: "0.1"
  type: guide
  library: "@eristack/schema"
sources:
  - packages/groups/schema/docs/cli.md
  - packages/groups/schema/docs/parity.md
  - packages/groups/schema/docs/getting-started.md
---

# eristack-schema CLI

## Config (`eristack-schema.config.ts`)

```ts
import { defineSchemaConfig } from "@eristack/schema/db";

export default defineSchemaConfig({
  outputs: [
    {
      definition: "./src/schema/area.schema.ts", // exports `tables`
      drizzle: {
        out: "./src/generated/drizzle/tables.generated.ts",
        dialects: ["pgsql", "mysql", "sqlite"],
        // omit idColumn for standalone UUID v4 (`crypto.randomUUID()`); Eristack packages set:
        idColumn: { module: "@eristack/primitives/entity-id/drizzle", name: "entityIdColumn" },
      },
      prisma: {
        out: "./prisma/area.{provider}.prisma",
        providers: ["postgresql", "sqlite"],
        modelNames: { records: "MyRecords" },
      },
    },
  ],
});
```

Paths resolve relative to the config file. `.ts` configs load via `tsx` (`import("tsx/esm/api")`).

## Commands

- `eristack-schema generate [--cwd] [--config]` — write outputs (idempotent)
- `eristack-schema check` — exit 1 on drift; suggests `generate`
- `eristack-schema check --workspace [--root]` — all configs under `packages/`
- `eristack-schema describe <definition>`
- `eristack-schema parity --url <postgres>`

## Tests without spawning CLI

```ts
import { runGenerate, runCheck, loadSchemaConfig } from "@eristack/schema/db";
import { comparePostgresSchemas } from "@eristack/schema/db/parity";
```

## Parity

`comparePostgresSchemas({ url, tables, knownDifferences?, idColumn?, prismaCli? })` applies Prisma migrate-diff SQL and Drizzle `drizzleDdl` in separate throwaway schemas, then compares `information_schema`. `noPrimaryKey` tables report expected PK gaps in `report.notes`. Config `knownDifferences: [{ table, reason }]` skips whole tables. Never uses `db push` or `migrate reset`.