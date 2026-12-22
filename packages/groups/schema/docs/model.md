---
title: Field model
description: Field kinds, modifiers, TypeScript port types, physical column mapping, foreign keys and index shapes
---

# Field model

## Kinds

| Builder | Purpose |
|---------|---------|
| `id()` | App-generated entity id (UUID string) |
| `text({ maxLength?, varchar? })` | Unicode string; `varchar: true` + `maxLength` → PostgreSQL `varchar(n)`; MySQL `varchar(n)` when `maxLength` set |
| `decimal({ precision?, scale? })` | Decimal string port type; PostgreSQL `numeric` / Prisma `Decimal`; MySQL `decimal(28,8)` when bounds omitted |
| `int()` | 32-bit integer |
| `bigint()` | 64-bit integer — port type **`bigint`** (stores may narrow when safe) |
| `bool()` | Boolean |
| `timestamp({ mode })` | `date` → `Date`, `iso` → ISO string, `epoch-ms` → ms number |
| `json<T>()` | JSON value; port type `T` (default `unknown`) |
| `instant(logicalName, options?)` | Instant pair expanded to `{logical}_at` + `{logical}_timezone` (same names/types as `@eristack/primitives/timestamp` `instantField`) |
| `wall(logicalName, options?)` | Wall pair expanded to `{logical}_local` + `{logical}_timezone` (same names/types as `wallField`) |

## Modifiers (immutable chain)

`.nullable()`, `.default(value)`, `.unique()`, `.primaryKey()`, `.column("sql_name")`, `.describe("…")`.

`instant()` / `wall()` accept `.nullable()` (both columns), `.notNull()` (default), `.describe()`, and `InstantFieldOptions` (`naming`, `timezoneColumn`) matching the primitives helpers.

SQL names default from the property key (`camelCase` → `snake_case`). Overrides must stay **snake_case**.

## Physical mapping (generators)

| kind | PostgreSQL | MySQL | SQLite | Prisma PostgreSQL | Prisma SQLite |
|------|------------|-------|--------|-------------------|---------------|
| id | uuid | char(36) | text | String @db.Uuid | String |
| text | text or varchar(n) | varchar(n)/text | text | String or @db.VarChar(n) when `varchar: true` | String |
| decimal | numeric | decimal(p,s) | text | Decimal @db.Decimal | String |
| int | integer | int | integer | Int | Int |
| bigint | bigint | bigint | integer | BigInt | BigInt |
| bool | boolean | boolean | integer 0/1 | Boolean | Boolean |
| timestamp date | timestamptz | datetime | integer ms / per dialect | DateTime @db.Timestamptz(3) | DateTime / BigInt for epoch-ms |
| timestamp iso | timestamptz / text | datetime / text | text | DateTime | DateTime |
| timestamp epoch-ms | per dialect | per dialect | integer ms | BigInt on sqlite per spike | BigInt |
| json | jsonb | json | text json | Json @db.JsonB | Json |
| instant `{n}_at` | timestamptz | datetime(3) | text | DateTime @db.Timestamptz(6) | String |
| instant/wall `{n}_timezone` | varchar(64) | varchar(64) | text | String @db.VarChar(64) | String |
| wall `{n}_local` | text | varchar(64) | text | String | String |

See `planning/schema/spike.md` for SQLite timestamp interop.

## Relations: foreign keys

Declare a foreign key on the column, or on the table when it is composite or needs a stable name. The same declaration drives Drizzle (`.references()` / `foreignKey()`), Prisma (`@relation`) and parity.

```ts
columns: {
  partnerId: id().references("partners.id", { onDelete: "cascade" }),
  parentJobId: id().nullable().references("jobs.id", { onDelete: "set null" }), // self-reference
  createdBy: id().references("platform.users.id"), // another table set in the same config
},
foreignKeys: [
  {
    name: "job_line_notes_line_fk", // optional
    columns: ["jobId", "lineNo"],
    references: { table: "jobLines", columns: ["jobId", "lineNo"] },
    onDelete: "cascade",
    onUpdate: "restrict",
  },
],
```

- **Target:** `"table.column"` or `"area.table.column"` (or `{ table, column, area? }`). `table` is the **key** in the table set (the SQL name also resolves).
- **Actions:** `"no action"` (default), `"cascade"`, `"set null"`, `"restrict"`, `"set default"`. `onUpdate` is optional.
- **Name:** default `{table}_{cols}_{target}_{targetCols}_fk` — exactly what `drizzle-kit` generates. Prisma emits the same name via `map:` on Postgres, so both ORMs migrate to the same constraint. SQLite has no named foreign keys.
- **Validation:** target table/column must exist; local and target column kinds (and timestamp `mode`) must match; the target columns must be the primary key, a `.unique()` column or a unique index; `"set null"` needs nullable columns; constraint names are unique. See [errors](./errors.md).
- **Self-references and cycles** between tables of one set are fine.
- **Cross-set references** (`"platform.users.id"`) need both table sets to be app-owned: `defineTableSet({ area, fixedNames: true, tables })`, listed in the **same** `eristack-schema.config`. Sets must not reference each other in a cycle — merge them into one set instead. Library sets with `prefix` / `tableNameParam` cannot be referenced across sets.

`fixedNames: true` is the app-owned naming mode: table names are literal, and the Drizzle output is one factory per dialect returning every table (`createPgsqlErpTables(refs?)`), like prefix mode but without the prefix parameter.

## Index shapes

```ts
indexes: [
  { name: "jobs_partner_idx", columns: ["partnerId"] },                                   // plain
  { name: "ports_code_lower_idx", columns: [{ expression: "lower({code})" }], unique: true },
  { name: "jobs_created_desc_idx", columns: [{ column: "createdAt", order: "desc" }] },
  { name: "jobs_open_idx", columns: ["partnerId"], where: "{archivedAt} is null" },
],
```

`{property}` placeholders in `expression` and `where` are property names; the generators substitute the column.

| Shape | Drizzle (pgsql / sqlite) | Drizzle (mysql) | Prisma |
|-------|--------------------------|-----------------|--------|
| plain, composite, unique | yes | yes | `@@index` / `@@unique` |
| `order: "desc"` | yes | yes | `@@index([col(sort: Desc)])` |
| `expression` | yes | `MYSQL_EXPRESSION_INDEX_UNSUPPORTED` | comment only |
| `where` (partial) | yes | `MYSQL_PARTIAL_INDEX_UNSUPPORTED` | comment only |

Prisma cannot express expression or partial indexes. The generated `.prisma` carries a `// eristack: index "…" …` comment, `prisma validate` stays green, and the index exists only where Drizzle migrations create it. Choose Drizzle as the migration source when you use them.
