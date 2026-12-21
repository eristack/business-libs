---
title: Field model
description: Field kinds, modifiers, TypeScript port types, and physical column mapping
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

## Modifiers (immutable chain)

`.nullable()`, `.default(value)`, `.unique()`, `.primaryKey()`, `.column("sql_name")`, `.describe("…")`.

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

See `planning/schema/spike.md` for SQLite timestamp interop.