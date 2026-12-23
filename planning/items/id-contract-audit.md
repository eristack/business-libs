# Id contract audit: `id()` on Postgres vs caller `string` ids

Owner rule: ids the **app** chooses are `text` on every dialect; ids the **library** generates stay native uuid (UUID v7). Schema `id()` maps to **uuid** on Postgres and **text** on SQLite (`packages/groups/schema/docs/model.md`). Caller-chosen keys use `text({ maxLength: 64 }).primaryKey()`.

Evidence: `packages/groups/*/tests/id-contract.pg.test.ts`. Converted tables use plain `it("accepts slug ids on Postgres")`. Remaining library-generated tables keep `it.fails("accepts slug ids on Postgres")` so a later contract change turns the suite red. SQLite slug inserts are plain `it` and pass.

Postgres error on remaining uuid tables (Drizzle / `pg`): `invalid input syntax for type uuid: "slug-1"` (SQLSTATE `22P02`). Prisma: `Invalid input value: invalid input syntax for type uuid: "fmt-job"` on `findUnique`.

Rbac, epoch, idempotency, and oauth keys are already `text()` and are out of this trap.

## Results

| package | table | caller can supply id (API call) | Postgres result | SQLite result | library-generated? | notes |
| --- | --- | --- | --- | --- | --- | --- |
| `@eristack/access` | `jwt_auth_credentials` | yes — `CredentialStore.save({ id })` | rejects: `invalid input syntax for type uuid` | accepts `slug-1` | yes — `registerCredentials` always calls `generateId()` | Library-generated. UUID kept by decision. Core API never takes a credential id. Store API does. Prisma store same reject. |
| `@eristack/access` | `jwt_auth_refresh_tokens` | yes — `RefreshTokenStore.save({ id })` | rejects: `invalid input syntax for type uuid` | accepts `slug-1` | yes — `issueTokens` always calls `generateId()` | Library-generated. UUID kept by decision. Core API never takes a refresh id. Store API does. Prisma store same reject. |
| `@eristack/business` | `doc_number_formats` | yes — `registerFormat({ id })` / `FormatStore.save({ id })` | accepts slug ids | accepts `slug-1` | omitted `id` uses `entityIdFactory` | Converted: caller-chosen opaque text key (max 64). Invalid ids throw `DOC_NUMBER_FORMAT_ID_INVALID`. |
| `@eristack/business` | `doc_number_sequences` | yes — `createDrizzleSequenceStore({ idFactory })` / `createPrismaSequenceStore({ idFactory })` | rejects: `invalid input syntax for type uuid` | accepts `slug-1` via `idFactory` | yes — default `idFactory` is `entityIdFactory` | Library-generated. UUID kept by decision. `formatId` is already `text`. Sequence row `id` is uuid. Public allocate API does not return the row id; round-trip asserted via `allocateNext` / `getCurrent`. |
| `@eristack/business` | `hcl_entries` | yes — `ledger.append({ id })` / `LedgerEntryStore.append` | accepts slug ids | accepts `slug-1` | omitted `id` uses `entityIdFactory` | Converted: caller-chosen opaque text key (max 64). Same table for financial-ledger and stock-movement (default prefix `hcl`; apps may rename). Invalid ids throw `LEDGER_ENTRY_ID_INVALID`. Snapshots PK is `chainId` text. |
| `@eristack/business` | `qups_pricing_profiles` | yes — `registerProfile({ id })` / `PricingProfileStore.save({ id })` | accepts slug ids | accepts `slug-1` | omitted `id` uses `idFactory` | Converted: caller-chosen opaque text key (max 64). Invalid ids throw `PRICING_PROFILE_ID_INVALID`. `profile_id` on child tables is already `text`. |
| `@eristack/business` | `qups_pricing_fields` | yes — `PricingProfileStore.save({ fields: [{ id }] })` | rejects: `invalid input syntax for type uuid` | accepts `slug-1` | yes — `registerProfile` assigns field ids via `idFactory`; field seeds omit `id` | Library-generated. UUID kept by decision. Profile id can be a slug while a field id stays uuid. |
| `@eristack/business` | `qups_pricing_line_modifiers` | yes — `PricingLineStore.save({ modifiers: [{ id }] })`; `saveLine` modifiers may carry `id` | rejects: `invalid input syntax for type uuid` | accepts `slug-1` | yes — omitted modifier `id` uses `idFactory` | Library-generated. UUID kept by decision. Line table `id` is app-owned (typically text). Prisma line store exists; package Prisma tests use a memory line store, so this row was exercised on the Drizzle line store. |
| `@eristack/business` | `val_cost_layers` | yes — `receive({ layerId })` / `LayerStore.set` | accepts slug ids | accepts `slug-1` | omitted `layerId` uses `idFactory` | Converted: caller-chosen opaque text primary key (max 64). `unit_cost_amount` is `NOT NULL` (`CostLayer.unitCost` is a non-null string). Invalid ids throw `VALUATION_LAYER_ID_INVALID`. |
| `@eristack/payments` | `payment_manager_payment_intents` | yes — `PaymentManagerStore.insertIntent({ id })` | rejects: `invalid input syntax for type uuid` | accepts `slug-1` | yes — `createIntent` calls `generateEntityId()` | Library-generated. UUID kept by decision. High-level API does not take an intent id. Store API does. Prisma store same reject. |
| `@eristack/payments` | `payment_manager_gateway_events` | yes — `appendGatewayEvent({ id })` | rejects: `invalid input syntax for type uuid` | accepts `slug-1` | yes — `handleWebhook` calls `generateEntityId()` | Library-generated. UUID kept by decision. Prisma store same reject. |
| `@eristack/files` | `file_manager_files` | yes — `FileRecordStore.insert({ id })` | rejects: `invalid input syntax for type uuid` | accepts `slug-1` | yes — `beginPresignedUpload` / `uploadFromServer` call `generateEntityId()` | Library-generated. UUID kept by decision. `BeginPresignedUploadInput` has no `fileId`. Session `fileId` is the generated row id. Store insert can take a slug. Prisma store same reject. |
| `@eristack/messaging` | `comms_messages` | yes — `CommsStore.insertMessage({ id })` | rejects: `invalid input syntax for type uuid` | accepts `slug-1` | yes — `send` calls `generateEntityId()` | Library-generated. UUID kept by decision. Prisma store same reject. |
| `@eristack/messaging` | `comms_delivery_events` | yes — `appendDeliveryEvent({ id })` | rejects: `invalid input syntax for type uuid` | accepts `slug-1` | yes — webhook handling calls `generateEntityId()` | Library-generated. UUID kept by decision. `messageId` is already `text`. Prisma store same reject. |
| `@eristack/runtime` | `outbox_messages` | yes — `enqueue({ id })` (required) | accepts slug ids | accepts `slug-1` | no — caller must pass `id` | Converted: caller-chosen opaque text key (max 64). Invalid ids throw `OUTBOX_MESSAGE_ID_INVALID`. Every enqueue is a caller-chosen id. |

Library-generated UUID v7 ids round-trip on Postgres and SQLite for every table above.

## Databases created before schema 0.1.0 (text ids)

`@eristack/schema` 0.1.0 maps `id()` to uuid on Postgres. A Postgres database whose **library-generated** tables were created with **text** `id` columns (SQLite-shaped DDL, hand-written tables, or generators from before that mapping) must migrate those columns before using current Drizzle/Prisma adapters.

Postgres user must `ALTER COLUMN … TYPE uuid` (or `USING id::uuid`) on remaining library-generated tables:

- `jwt_auth_credentials.id`
- `jwt_auth_refresh_tokens.id`
- `doc_number_sequences.id`
- `qups_pricing_fields.id`
- `qups_pricing_line_modifiers.id`
- `payment_manager_payment_intents.id`
- `payment_manager_gateway_events.id`
- `file_manager_files.id`
- `comms_messages.id`
- `comms_delivery_events.id`

UUID-valued rows (`generateEntityId()` / UUID v7 strings) cast cleanly with `id::uuid`. Slug rows (`slug-1` and any other non-uuid text) do **not** cast and block the `ALTER`. Those rows must be rewritten to uuid values.

Caller-chosen tables now use `text` on every dialect. A Postgres database whose schema-first tables still store those columns as `uuid` must `ALTER COLUMN … TYPE text USING id::text`:

- `doc_number_formats.id`
- `hcl_entries.id` (and the same column on financial-ledger / stock-movement prefixes)
- `qups_pricing_profiles.id` (`profile_id` on child tables is already `text`)
- `val_cost_layers.id` (also add the primary key and `NOT NULL` on `unit_cost_amount`)
- `outbox_messages.id`

SQLite needs no type change: both `id()` and `text()` are text there.
