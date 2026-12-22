# Id contract audit: `id()` on Postgres vs caller `string` ids

Audit only (no library fix). Schema `id()` maps to **uuid** on Postgres and **text** on SQLite (`packages/groups/schema/docs/model.md`). Many public APIs take `id: string`, so a slug such as `fmt-job` or `slug-1` is accepted by TypeScript and SQLite and rejected by Postgres.

Evidence: `packages/groups/*/tests/id-contract.pg.test.ts`. Postgres cases that currently reject slugs are `it.fails("accepts slug ids on Postgres")`. SQLite slug inserts are plain `it` and pass.

Postgres error (Drizzle / `pg`): `invalid input syntax for type uuid: "slug-1"` (SQLSTATE `22P02`). Format-store `save` fails on the lookup `where id = $1` before insert. Prisma: `Invalid input value: invalid input syntax for type uuid: "fmt-job"` on `findUnique`.

Rbac, epoch, idempotency, and oauth keys are already `text()` and are out of this trap.

## Results

| package | table | caller can supply id (API call) | Postgres result | SQLite result | library-generated? | notes |
| --- | --- | --- | --- | --- | --- | --- |
| `@eristack/access` | `jwt_auth_credentials` | yes — `CredentialStore.save({ id })` | rejects: `invalid input syntax for type uuid` | accepts `slug-1` | yes — `registerCredentials` always calls `generateId()` | Core API never takes a credential id. Store API does. Prisma store same reject. |
| `@eristack/access` | `jwt_auth_refresh_tokens` | yes — `RefreshTokenStore.save({ id })` | rejects: `invalid input syntax for type uuid` | accepts `slug-1` | yes — `issueTokens` always calls `generateId()` | Core API never takes a refresh id. Store API does. Prisma store same reject. |
| `@eristack/business` | `doc_number_formats` | yes — `registerFormat({ id })` / `FormatStore.save({ id })` | rejects: `invalid input syntax for type uuid: "fmt-job"` | accepts `slug-1` | yes — omitted `id` uses `entityIdFactory` | Confirmed owner ticket (`fmt-job`). Prisma store same reject. |
| `@eristack/business` | `doc_number_sequences` | yes — `createDrizzleSequenceStore({ idFactory })` / `createPrismaSequenceStore({ idFactory })` | rejects: `invalid input syntax for type uuid` | accepts `slug-1` via `idFactory` | yes — default `idFactory` is `entityIdFactory` | `formatId` is already `text`. Sequence row `id` is uuid. Public allocate API does not return the row id; round-trip asserted via `allocateNext` / `getCurrent`. |
| `@eristack/business` | `hcl_entries` | yes — `ledger.append({ id })` / `LedgerEntryStore.append` | rejects: `invalid input syntax for type uuid` | accepts `slug-1` | yes — omitted `id` uses `entityIdFactory` | Same table for financial-ledger and stock-movement (default prefix `hcl`; apps may rename). Snapshots PK is `chainId` text. Prisma store same reject. |
| `@eristack/business` | `qups_pricing_profiles` | yes — `registerProfile({ id })` / `PricingProfileStore.save({ id })` | rejects: `invalid input syntax for type uuid` | accepts `slug-1` | yes — omitted `id` uses `idFactory` | Prisma profile store same reject. |
| `@eristack/business` | `qups_pricing_fields` | yes — `PricingProfileStore.save({ fields: [{ id }] })` | rejects: `invalid input syntax for type uuid` | accepts `slug-1` | yes — `registerProfile` assigns field ids via `idFactory`; field seeds omit `id` | Profile id can be a uuid while a field id is a slug; field insert still hits uuid. |
| `@eristack/business` | `qups_pricing_line_modifiers` | yes — `PricingLineStore.save({ modifiers: [{ id }] })`; `saveLine` modifiers may carry `id` | rejects: `invalid input syntax for type uuid` | accepts `slug-1` | yes — omitted modifier `id` uses `idFactory` | Line table `id` is app-owned (typically text). Prisma line store exists; package Prisma tests use a memory line store, so this row was exercised on the Drizzle line store. |
| `@eristack/business` | `val_cost_layers` | yes — `receive({ layerId })` / `LayerStore.set` | rejects: `invalid input syntax for type uuid` | accepts `slug-1` | yes — omitted `layerId` uses `idFactory` | `id` is uuid but not a SQL primary key (`@@id([keyId, id])`). Prisma layer store same reject. |
| `@eristack/payments` | `payment_manager_payment_intents` | yes — `PaymentManagerStore.insertIntent({ id })` | rejects: `invalid input syntax for type uuid` | accepts `slug-1` | yes — `createIntent` calls `generateEntityId()` | High-level API does not take an intent id. Store API does. Prisma store same reject. |
| `@eristack/payments` | `payment_manager_gateway_events` | yes — `appendGatewayEvent({ id })` | rejects: `invalid input syntax for type uuid` | accepts `slug-1` | yes — `handleWebhook` calls `generateEntityId()` | Prisma store same reject. |
| `@eristack/files` | `file_manager_files` | yes — `FileRecordStore.insert({ id })` | rejects: `invalid input syntax for type uuid` | accepts `slug-1` | yes — `beginPresignedUpload` / `uploadFromServer` call `generateEntityId()` | `BeginPresignedUploadInput` has no `fileId`. Session `fileId` is the generated row id. Store insert can take a slug. Prisma store same reject. |
| `@eristack/messaging` | `comms_messages` | yes — `CommsStore.insertMessage({ id })` | rejects: `invalid input syntax for type uuid` | accepts `slug-1` | yes — `send` calls `generateEntityId()` | Prisma store same reject. |
| `@eristack/messaging` | `comms_delivery_events` | yes — `appendDeliveryEvent({ id })` | rejects: `invalid input syntax for type uuid` | accepts `slug-1` | yes — webhook handling calls `generateEntityId()` | `messageId` is already `text`. Prisma store same reject. |
| `@eristack/runtime` | `outbox_messages` | yes — `enqueue({ id })` (required) | rejects: `invalid input syntax for type uuid` | accepts `slug-1` | no — caller must pass `id` | Every enqueue is a caller-chosen id. Prisma store same reject. |

Library-generated UUID v7 ids round-trip on Postgres and SQLite for every table above.

## Databases created before schema 0.1.0 (text ids)

`@eristack/schema` 0.1.0 maps `id()` to uuid on Postgres. A Postgres database whose library tables were created with **text** `id` columns (SQLite-shaped DDL, hand-written tables, or generators from before that mapping) must migrate those columns before using current Drizzle/Prisma adapters.

Postgres user must `ALTER COLUMN … TYPE uuid` (or `USING id::uuid`) on:

- `jwt_auth_credentials.id`
- `jwt_auth_refresh_tokens.id`
- `doc_number_formats.id`
- `doc_number_sequences.id`
- `hcl_entries.id` (and the same column on financial-ledger / stock-movement prefixes)
- `qups_pricing_profiles.id`
- `qups_pricing_fields.id`
- `qups_pricing_line_modifiers.id`
- `val_cost_layers.id`
- `payment_manager_payment_intents.id`
- `payment_manager_gateway_events.id`
- `file_manager_files.id`
- `comms_messages.id`
- `comms_delivery_events.id`
- `outbox_messages.id`

UUID-valued rows (`generateEntityId()` / UUID v7 strings) cast cleanly with `id::uuid`. Slug rows (`fmt-job`, `slug-1`, and any other non-uuid text) do **not** cast and block the `ALTER`. Those rows must be rewritten to uuid values, or the column must stay text if the owner chooses a text id contract for that table.

SQLite needs no type change: `id()` is already text there.
