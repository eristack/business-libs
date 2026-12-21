# @eristack/schema — plan

Owner decisions (locked): one release train (schema 0.1.0 + every package migrated onto it, no public API change); Drizzle dialects pg+mysql+sqlite, Prisma providers postgresql+sqlite (MySQL Prisma: documented unsupported); CI gets a Postgres service.

## Product
`@eristack/schema` — a group package (lowest layer, zero @eristack dependencies). Core: dependency-free table/field model. `./db`: database annotations. `./db/drizzle`, `./db/prisma`: **code generators** (emit committed, fully typed source, never runtime table builders — typed stores depend on exact column types). `./db/parity`: DDL/live-database comparison. CLI `eristack-schema generate|check`. Later subpaths (zod, openapi, form, backseat) are docs-only roadmap, not shipped.

## Model (v0.1)
Field kinds: `id` (uuid/char(36)/text, app-generated), `text({maxLength?})` (mysql varchar(maxLength) else text), `int`, `bigint`, `bool`, `timestamp({mode:"date"|"iso"|"epoch-ms"})` (port type: Date / ISO string / number), `json<T>()`. Modifiers: `.nullable()`, `.default(v)`, `.unique()`, `.pk()`, `.column("sql_name")`. Table-level: name (+prefix), composite `primaryKey`, `indexes` (unique or not, ordered columns). Row types inferred (`InferRow`, `InferInsert`). Out of scope (stay hand-written): qups line-columns (injected into app tables), primitives column helpers (money/timestamp/entityId), valuations only if it needs FKs (it does not).

Mapping table (generator source of truth; exact current Drizzle output must be reproduced):
| kind | pg | mysql | sqlite | Prisma pg | Prisma sqlite |
| id | uuid | char(36) | text | String @db.Uuid | String |
| text | text | varchar(n)/text | text | String (@db.VarChar(n) only if parity needs) | String |
| int | integer | int | integer | Int | Int |
| bigint | bigint | bigint | integer | BigInt | BigInt |
| bool | boolean | boolean | integer bool | Boolean | Boolean |
| timestamp | timestamptz(mode) | datetime(mode) | text (iso) / integer ms | DateTime @db.Timestamptz(3) | DateTime |
| json | jsonb | json | text json | Json @db.JsonB | Json |
Stores: Prisma ports are unchanged; stores normalise Date/BigInt/Json at the boundary. Cross-ORM guarantee is Postgres (live parity in CI); on SQLite it is best-effort for timestamps and documented.

## Phases and gates (each = one or more Composer runs; I verify, never trust summaries)
0. **Baseline + spike (before any migration).** (a) Golden DDL baseline: for every existing Drizzle table factory x dialect, `drizzle-kit/api` SQL saved as fixtures; (b) public export-surface snapshot of every package that will be migrated (names from dist/*.d.ts); (c) spike: do Prisma sqlite DateTime/Json read Drizzle's physical sqlite values (integer ms, text JSON)? Decide sqlite timestamp strategy from evidence. Gate: fixtures committed, spike note in planning/schema/spike.md.
1. **Scaffold** (me): package dir, ticket.yaml, exports, tsup, root intent.skills, mapping rows, labels, README table, changeset, tsx devDep.
2. **Core + db model** with validation errors, inference, unit tests. Gate: build/typecheck/test.
3. **Drizzle generator** reproducing baseline DDL byte-for-byte for all three dialects (golden tests) and emitting the same TS style (typed). **Prisma generator** for both providers; `prisma validate` on every output; CLI generate/check; parity module (live Postgres, skipIf no URL).
4. **Migration batches** (one package family per run, in order): runtime (epoch, idempotency, outbox, store) -> messaging -> payments -> files -> access (jwt-auth, oauth, rbac) -> business (doc-number, hash-chained-ledger, qups profile/side tables, valuations layers). Per batch: define schemas, generate, replace hand-written tables with thin re-exports (public names/types unchanged), regenerate Prisma fragments (provider-aware), update Prisma stores for DateTime/Json/BigInt, golden DDL unchanged, export surface unchanged, SQLite and Postgres-mode suites green, Postgres live parity green.
5. **@eristack/prisma** provider-aware fragment resolution and CLI (`--provider`), per-area exports `schema.postgresql.prisma` / `schema.sqlite.prisma`.
6. **CI + checks**: Postgres service in ci.yml, `ERISTACK_PRISMA_TEST_PG_URL`, root `schema:check` in `pnpm check`, drift check (generate then git diff clean), peers/exports/mapping.
7. **Docs/knowledge/web**: package docs (getting-started, model, generators, parity, migration guide, roadmap), skills (schema-core, schema-db-drizzle, schema-db-prisma), ai-knowledge knowledge+recipes+package-relationships, labels, web docs, backlog items closed, delegation log. Final: full check in both modes, release readiness.

## Risks
R1 sqlite DateTime physical format (spike decides). R2 typed output: generated Drizzle code must keep literal column types (golden type tests). R3 mysql cannot run here: DDL-text golden + drizzle-kit only. R4 Prisma @db.* attribute support per provider (validate every output). R5 scope creep: any table needing an unsupported feature stays hand-written and is listed with the reason.

R6 (from spike): @prisma/adapter-pg returned timestamptz values shifted by the host UTC offset (reproduced on a UTC+7 host). Fix in the Prisma batch: `openPrisma` (pg) and the test harness force session `timezone=UTC`; add a test run under `TZ=Asia/Jakarta`. SQLite strategy (from spike.md): epoch-ms -> Drizzle integer timestamp_ms + Prisma BigInt (store converts to Date); iso text -> Prisma DateTime; json -> Json; bool -> Boolean. Postgres: DateTime @db.Timestamptz(3), Json @db.JsonB, String @db.Uuid, @db.VarChar(n).

Decision (after batch 3): Prisma emits `DateTime` for every timestamp mode on BOTH providers (no BigInt on sqlite), so stores are provider-agnostic; (Superseded 2026-12-21: on SQLite, Prisma emits `String` for iso mode and the adapter uses `unixepoch-ms`, so Drizzle and Prisma share one file; default ids are UUID v7.) Fragment contract: `<area>.postgresql.prisma` and `<area>.sqlite.prisma`, exported as `./<area>/prisma/schema.postgresql.prisma` / `.sqlite.prisma`; `@eristack/prisma` resolves the `schema.prisma` specifier to the provider variant. Definitions live in `<package>/schema/<area>.schema.ts`, config in `<package>/eristack-schema.config.ts`.
