---
name: schema-core
description: >
  @eristack/schema — define tables once (fields, keys, indexes) and generate typed Drizzle
  tables and Prisma models for Postgres, SQLite and MySQL, with a Postgres parity check.
metadata:
  author: eristack
  version: "0.1"
  type: core
  library: "@eristack/schema"
sources:
  - packages/groups/schema/docs/index.md
---

# @eristack/schema

Dependency-free table/field model plus `/db` annotations. Generators read **TableIR** (`schemaVersion: 1`).

## Fields (`@eristack/schema`)

```ts
import { id, text, int, timestamp, json, instant, wall } from "@eristack/schema";

const col = text({ maxLength: 64 }).nullable().unique().describe("SKU");
const claims = json<Record<string, unknown>>().nullable();
const at = timestamp({ mode: "iso" });
const posted = instant("posted"); // posted_at + posted_timezone
const opened = wall("opened"); // opened_local + opened_timezone
```

## Tables (`@eristack/schema/db`)

```ts
import {
  defineTable,
  defineTableSet,
  id,
  text,
  timestamp,
  instant,
  normalizeTable,
  normalizeTableSet,
} from "@eristack/schema/db";

const refresh = defineTable({
  name: "jwt_auth_refresh_tokens",
  columns: {
    id: id().primaryKey(),
    tokenHash: text({ maxLength: 64 }).unique(),
    expiresAt: timestamp({ mode: "date" }),
    posted: instant("posted"),
    claims: json<Record<string, unknown>>().nullable(),
  },
});

const ir = normalizeTable(refresh);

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

const setIr = normalizeTableSet(idempotency);
```

Composite primary key:

```ts
defineTable({
  name: "qups_pricing_profile_modifier_kinds",
  columns: {
    profileId: text({ maxLength: 64 }),
    kind: text({ maxLength: 32 }),
  },
  primaryKey: ["profileId", "kind"],
});
```

Tables without a SQL primary key (Prisma-only `@@id`):

```ts
defineTable({
  name: "val_cost_layers",
  noPrimaryKey: true,
  prismaIdentifier: ["keyId", "id"],
  columns: { /* … */ },
});
```

### Relations and index shapes

```ts
const jobs = defineTable({
  name: "jobs",
  columns: {
    id: id().primaryKey(),
    number: text({ maxLength: 32 }),
    partnerId: id().references("partners.id", { onDelete: "cascade" }), // single column
    createdBy: id().references("platform.users.id"), // other set, same config
    parentJobId: id().nullable().references("jobs.id", { onDelete: "set null" }), // self
    createdAt: timestamp({ mode: "iso" }),
    archivedAt: timestamp({ mode: "iso" }).nullable(),
  },
  // composite / named: foreignKeys: [{ name?, columns, references: { table, columns }, onDelete?, onUpdate? }]
  indexes: [
    { name: "jobs_created_desc_idx", columns: [{ column: "createdAt", order: "desc" }] },
    { name: "jobs_open_idx", columns: ["partnerId"], where: "{archivedAt} is null" },
    { name: "jobs_number_lower_idx", columns: [{ expression: "lower({number})" }] },
  ],
});
```

Targets are table-set **keys**. Cross-set targets need `defineTableSet({ area, fixedNames: true, … })` on both sets in one `eristack-schema.config`; the Drizzle factory then takes `refs` (`createPgsqlErpTables({ platform: createPgsqlPlatformTables() })`). Prisma emits `@relation` plus back-relations with explicit actions; expression/partial indexes are Drizzle-only (Prisma gets a comment); MySQL throws instead of emitting them. Resolve a whole config with `resolveRelations(sets)`; generate/check/parity already do. Names default to `drizzle-kit`'s, so both ORMs migrate to the same constraints. Migrations come from `drizzle-kit` / `prisma migrate`, never from this package. Full rules: `docs/model.md`.

Errors throw `SchemaDefinitionError` at definition time (`MYSQL_INDEXED_TEXT_NEEDS_MAXLENGTH`, `NO_PRIMARY_KEY`, …). See `packages/groups/schema/docs/errors.md`.

## Drizzle generator (`@eristack/schema/db/drizzle`)

```ts
import { generateDrizzleModule, drizzleDdl } from "@eristack/schema/db/drizzle";

// Default (no idColumn): inline uuid/char(36)/text + crypto.randomUUID() — zero @eristack deps.
const moduleSource = generateDrizzleModule(setIr, {
  idColumn: { module: "@eristack/primitives/entity-id/drizzle", name: "entityIdColumn" },
});
const sql = await drizzleDdl(await importGenerated(), "pgsql");
```

See `docs/drizzle-generator.md` for the full mapping table and migration wrapper pattern.

## CLI

`eristack-schema` reads `eristack-schema.config.{ts,mjs,js}` and writes committed generator outputs. Use `generate` after definition edits, `check` / `check --workspace` in CI for drift, `parity --url` for Postgres DDL compare. Programmatic: `loadSchemaConfig`, `runGenerate`, `runCheck` from `@eristack/schema/db`. See `docs/cli.md` and skill `schema-cli`.