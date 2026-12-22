---
title: CLI
description: eristack-schema generate, check, describe, and parity commands
---

# CLI (`eristack-schema`)

The `eristack-schema` binary ships with `@eristack/schema`. It reads `eristack-schema.config.{ts,mjs,js}` at the package root and writes committed Drizzle/Prisma generator outputs.

## Config

```ts
// eristack-schema.config.ts
import { defineSchemaConfig } from "@eristack/schema/db";

export default defineSchemaConfig({
  outputs: [
    {
      definition: "./src/schema/widgets.schema.ts",
      drizzle: {
        out: "./src/generated/drizzle/tables.generated.ts",
        dialects: ["pgsql", "mysql", "sqlite"],
        // optional — omit for inline UUID v7; set to use @eristack/primitives entityIdColumn:
        // idColumn: { module: "@eristack/primitives/entity-id/drizzle", name: "entityIdColumn" },
      },
      prisma: {
        out: "./prisma/widgets.{provider}.prisma",
        providers: ["postgresql", "sqlite"],
        modelNames: { catalog: "AppWidgetsCatalog" },
      },
    },
  ],
});
```

All outputs of one config are resolved **together**: a foreign key may target a table set that is another output of the same config (`"platform.users.id"`); `generate`, `check` and `parity` fail with a `SchemaDefinitionError` if it cannot be resolved. List app-owned sets with `fixedNames: true` (see [model](./model.md)). Drizzle output for a set with cross-set keys takes the other set's tables as `refs`.

Paths in the config are resolved relative to the config file. Definition modules must export `tables` as a `defineTableSet` / `defineTable` object, a record of table defs, or an array of table defs. TypeScript configs and definitions load via `tsx` when installed.

## Commands

| Command | Purpose |
| --- | --- |
| `generate [--cwd dir] [--config file]` | Write all configured outputs (creates directories, LF newlines, trailing newline). Idempotent skip when bytes match. |
| `check [--cwd dir] [--config file]` | Regenerate in memory; exit `1` if any file is missing or differs. Message suggests `eristack-schema generate`. |
| `check --workspace [--root dir]` | Discover every `eristack-schema.config.*` under `packages/` (recursive) and run `check` for each. |
| `describe <definition>` | Print `describeTable` text for each table in a definition file, including foreign keys and index shapes. |
| `parity --sqlite [--cwd] [--config]` | SQLite Drizzle↔Prisma physical interop per table (no server). |
| `parity --url <postgres-url> [--cwd] [--config]` | Run Postgres DDL parity (see [parity](./parity.md)); exit `1` on differences. |

`--help` and `--version` are supported.

## Exit codes

| Code | Meaning |
| --- | --- |
| `0` | Success |
| `1` | User error, drift (`check`), or parity failure |

## Programmatic API

Import from `@eristack/schema/db`:

- `loadSchemaConfig({ cwd?, configPath? })`
- `runGenerate` / `runCheck` — structured reports for tests and tooling
- `discoverSchemaConfigPaths(rootDir)` — workspace discovery

## CI

```yaml
# Drift (per package)
- run: pnpm exec eristack-schema check --workspace --root .

# Parity (with Postgres service)
- run: pnpm exec eristack-schema parity --url "$ERISTACK_PRISMA_TEST_PG_URL" --cwd packages/groups/runtime
  env:
    ERISTACK_PRISMA_TEST_PG_URL: postgres://...
```

Typical workflow: edit definitions → `eristack-schema generate` → commit outputs → `check` / `check --workspace` in CI.