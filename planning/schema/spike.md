# Schema spike — Prisma 7 physical column interoperability (R1)

Evidence from `packages/groups/prisma/tests/_spike/` experiments (Dec 2025). Harness: `@internal/test-harness` `createPrismaSqliteTestClient`, Postgres via `ERISTACK_PRISMA_TEST_PG_URL=postgres://localhost:5432/eristack_prisma_pg`.

## Results matrix

| Kind | Dialect | Drizzle physical (written) | Emit Prisma type / attributes | Interop | Store conversion |
|------|---------|------------------------------|-------------------------------|---------|------------------|
| `timestamp` epoch-ms | sqlite | `INTEGER` ms (`integer` `mode:"timestamp_ms"`) | **`BigInt`** (no `@db`; maps to INTEGER/BIGINT) — **not** bare `DateTime` if Drizzle owns DDL | **PASS** read/write both ways when column is INTEGER ms (existing doc-number fragments) | `Number(ms)` ↔ `Date` at store |
| `timestamp` epoch-ms | sqlite | same | `DateTime` (Prisma DDL: `DATETIME`) | **PASS** read ms + ISO via affinity; **FAIL** strict physical parity | `Date` at Prisma boundary |
| `timestamp` iso | sqlite | `TEXT` ISO (`text` column) | `DateTime` | **PASS** both directions | `Date` |
| `json` | sqlite | `TEXT` JSON (`text` `mode:"json"`) | `Json` (Prisma DDL: `JSONB`) | **PASS** object round-trip | plain object; nullable: `JsonNull` → JSON `null` text, `DbNull` → SQL NULL |
| `bool` | sqlite | `INTEGER` 0/1 (`mode:"boolean"`) | `Boolean` (Prisma DDL: `BOOLEAN`) | **PASS** | none (Prisma/driver maps) |
| `bigint` / large int | sqlite | `INTEGER` | `BigInt` | **PASS** within JS safe integer on read path | `bigint` ↔ `number` where safe |
| `int` | sqlite | `INTEGER` | `Int` | **PASS** | none |
| `text` | sqlite | `TEXT` | `String` | **PASS** | none |
| `id` uuid | pg | `uuid` | `String` `@db.Uuid` + `@map` snake columns | **PASS** when same DDL author | none |
| `timestamp` | pg | `timestamptz` (`mode:"date"`\|`"string"`) | `DateTime` `@db.Timestamptz(3)` + `@map` | **PASS** types in `information_schema` (precision 3); μs input truncated to ms | `Date`; see TZ note below |
| `json` | pg | `jsonb` | `Json` `@db.JsonB` | **PASS** | object |
| `text` bounded | pg | `varchar(n)` | `String` `@db.VarChar(n)` | **PASS** | none |
| `int` / `bigint` / `bool` | pg | `integer` / `bigint` / `boolean` | `Int` / `BigInt` / `Boolean` | **PASS** | `bigint` as needed |

## Experiment evidence (short)

**SQLite a** — Drizzle write: `at=1735000000123 typeof=integer`. Prisma `DateTime` read: PASS same ms. Prisma `DateTime` write: physical `typeof=text`, value `2024-12-24T00:26:40.123+00:00` (ISO, not integer). Drizzle `timestamp_ms` read after Prisma write: PASS (affinity).

**SQLite b** — ISO text write/read with Prisma `DateTime`: PASS. Prisma writes `+00:00` offset form, not `Z`.

**SQLite c** — Drizzle JSON in TEXT: PASS Prisma read. `JsonNull` → stored `"null"` string; `DbNull` → SQL `null`. Prisma JSON write: TEXT bytes.

**SQLite d** — Drizzle bool int + integer big: Prisma `Boolean`/`BigInt` read PASS; Prisma write `flag=0|1`, `big=123`.

**SQLite DDL (Prisma `migrate diff`)** — `DateTime` → `"at" DATETIME`; `Json` → `JSONB`; `Boolean` → `BOOLEAN`; `BigInt` → `BIGINT`. Differs from Drizzle factories (`INTEGER` ms, `TEXT` json).

**Postgres e** — SQL insert `timestamptz` with `Z`: raw `pg` Date `2026-01-15T10:30:45.123Z`. Prisma `DateTime` read in UTC+7 host: FAIL `getTime()` +7h vs SQL instant (`iso=2026-01-15T17:30:45.123Z`); DB text `2026-01-15 17:30:45.123+07` is correct wall for zone.

**Postgres f** — Prisma create timestamptz/jsonb/uuid/varchar: `information_schema` shows `uuid`, `timestamptz(3)`, `jsonb`, `varchar(64)`, `int4`, `int8`, `bool`. Prisma write `2026-06-01T00:00:00.000Z` read back `2026-05-31T17:00:00.000Z` on UTC+7 host (same +7h class of issue).

**Postgres g** — Prisma `migrate diff` emits quoted camelCase columns unless `@map` (spike model without maps). With `@map` on fields, expect parity on types/nullability; **timestamp precision**: Prisma `@db.Timestamptz(3)` vs Drizzle often default **6** — verify in generator golden DDL. `drizzle-kit` `generateMigration` from spike script returned empty (harness path/API); manual compare: same logical types when snake_case names aligned.

## RECOMMENDATION — SQLite timestamp strategy

**Do not rely on a single portable `DateTime` field to match Drizzle’s `integer` epoch-ms columns.**

1. **Canonical for `@eristack/schema` sqlite `timestamp({mode:"epoch-ms"})`:** emit Drizzle `integer timestamp_ms` + Prisma **`BigInt`** on the mapped column (continue current fragment pattern). Stores convert **`BigInt` ↔ `Date`** at the boundary. Cross-ORM guarantee: **same INTEGER ms bytes** (PASS).

2. **For sqlite `timestamp({mode:"iso"})`:** emit Drizzle `text` + Prisma **`DateTime`** (or `String` if you want zero conversion; spike shows `DateTime` is fine). Physical TEXT ISO; best-effort if mixed writers (Prisma uses `+00:00`).

3. **Postgres `timestamp`:** emit Drizzle `timestamptz` + Prisma `DateTime @db.Timestamptz(3)` with **`@map`**; CI live parity is the hard guarantee. Align fractional precision (3 vs 6) in generator mapping.

4. **Postgres cross-ORM on one DB:** same `@map` names and native `@db.*` on Prisma side; one migrator per database (per `schema-fragments.md`). Do not assume Drizzle-created PG + portable Prisma fragments without native attributes.

## Surprises

- Prisma 7 SQLite `DateTime` **writes ISO TEXT**, not integer ms, while still **reading** integer ms (SQLite affinity).
- Prisma SQLite DDL uses **`DATETIME` / `JSONB` / `BOOLEAN` / `BIGINT`**, not Drizzle’s `INTEGER` ms + `TEXT` json.
- `JsonNull` vs `DbNull` on sqlite JSON optional: JSON null literal vs SQL NULL (distinct bytes).
- Prisma PG adapter on **UTC+7** host returned `Date` values **+7h** off DB timestamptz inserted correctly via `pg` — treat as store/TZ hazard until retested with `TZ=UTC` or adapter config; not a column-type mismatch.