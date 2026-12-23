---
name: doc-number-adapters
description: >
  @eristack/business/doc-number adapters: drizzle FormatStore + SequenceStore
  (doc_number_formats / doc_number_sequences), rest format CRUD + preview,
  express createDocNumberRouter, nest DocNumberModule, client createDocNumberClient,
  react DocNumberProvider / useDocNumberFormats. Use when persisting formats
  or wiring format-configuration HTTP/frontend shells; app injects db + docNumber.
metadata:
  type: adapter
  library: '@eristack/business/doc-number'
sources:
  - 'eristack/business-libs:packages/capability/doc-number/docs/wiring-production.md'
---

# @eristack/business/doc-number — Adapters

Package never opens DB connections or invents API base URLs. App injects `db`,
tables, `docNumber`, and client `baseUrl` / `getHeaders`.

## Drizzle

Default tables: `doc_number_formats`, `doc_number_sequences`. Format `id` is `text` / `varchar(64)` on every dialect; sequence row `id` stays UUID v7.

## Upgrading format ids

`doc_number_formats.id` is an app-supplied opaque text key on every dialect (max 64). Sequence row ids stay UUID v7. `doc_number_sequences.format_id` is already `text`.

Postgres databases created from the earlier schema-first tables still have `formats.id` as `uuid`. Convert in place:

```sql
ALTER TABLE doc_number_formats
  ALTER COLUMN id TYPE text USING id::text;

SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'doc_number_sequences'
  AND column_name = 'format_id';
```

If the table already used the older text schema, confirm `formats.id` is `text` and skip the `ALTER`. Rewrite format ids and `format_id` together only when the id values themselves change. Prisma Postgres fragments now emit `id String @id` with no `@db.Uuid`. Full notes: package doc `docs/doc-number/stores.md` § Upgrading format ids.

```ts
import { createDocNumber } from "@eristack/business/doc-number";
import {
  createDocNumberFormatTable,
  createDocNumberSequenceTable,
  createDrizzleFormatStore,
  createDrizzleSequenceStore,
} from "@eristack/business/doc-number/drizzle";

const docNumber = createDocNumber({
  formats: createDrizzleFormatStore({ dialect: "pgsql", db, table: formatTable }),
  sequences: createDrizzleSequenceStore({ dialect: "pgsql", db, table: sequenceTable }),
});
```

Atomic allocation (Postgres production, SQLite tests): `createAtomicDocNumberIncrementer({ dialect, db, table })` — one `INSERT … ON CONFLICT DO UPDATE … RETURNING`. Seed after import: `raiseDocNumberSequence(options, { formatId, periodKey, scope? }, min)` (never lowers).

## Prisma

Definitions: `schema/doc-number.schema.ts` → `eristack-schema generate` (do not edit `tables.generated.ts`).

`eristack-prisma schema sync @eristack/business/doc-number/prisma/schema.postgresql.prisma --provider postgresql` → `prisma generate`.

```ts
import {
  createPrismaFormatStore,
  createPrismaSequenceStore,
} from "@eristack/business/doc-number/prisma";

const docNumber = createDocNumber({
  formats: createPrismaFormatStore(prisma),
  sequences: createPrismaSequenceStore({ prisma }),
});
```

SQLite: Drizzle/Prisma sequence rows are byte-compatible; sequence ids use `generatePrismaEntityId` (UUID v7). Optional `{ prisma, provider?, idFactory? }`.

## Format configuration HTTP

Headless REST for settings UIs (not document allocation). Mount behind your auth.

| Method | Path | Action |
| --- | --- | --- |
| GET | `/formats?entityKey=` | list |
| GET | `/formats/active?entityKey=` | active |
| GET | `/formats/:id` | by id |
| POST | `/formats` | create |
| PATCH | `/formats/:id` | update |
| POST | `/preview` | preview pattern |

```ts
// Express
import { createDocNumberRouter } from "@eristack/business/doc-number/express";
app.use("/doc-number", requireAdmin, createDocNumberRouter({ docNumber }));

// Nest
import { DocNumberModule } from "@eristack/business/doc-number/nest";
DocNumberModule.registerAsync({
  inject: [DRIZZLE],
  useFactory: (db) => ({
    docNumber: createDocNumber({
      formats: createDrizzleFormatStore({ dialect: "pgsql", db, table: formatTable }),
      sequences: createDrizzleSequenceStore({ dialect: "pgsql", db, table: sequenceTable }),
    }),
  }),
});
```

Activating a format deactivates siblings for the same `entityKey`.

## Client + React

```ts
import { createDocNumberClient } from "@eristack/business/doc-number/client";
import {
  DocNumberProvider,
  useDocNumberFormats,
  createFormatFormOptions,
} from "@eristack/business/doc-number/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { useForm } from "@tanstack/react-form";

// /client = HTTP only (also the base for future Vue/Svelte adapters)
const client = createDocNumberClient({
  baseUrl: () => appConfig.apiUrl,
  getHeaders: () => ({ Authorization: `Bearer ${token}` }),
});

function Settings() {
  // TanStack Query under the hood — app owns QueryClientProvider
  const { formats, active, createFormat } = useDocNumberFormats("invoice");

  const form = useForm({
    ...createFormatFormOptions({
      entityKey: "invoice",
      onSubmit: async (value) => {
        await createFormat(value);
      },
    }),
  });
}
```

`/react` wraps `/client` with TanStack Query mutations/queries and optional Form option factories — no UI widgets.

## Backseat (Horizon A)

```ts
import {
  createBackseatDocNumberStores,
  registerDocNumberBackseat,
} from "@eristack/backseat/modules/doc-number";
import { createIndexedDbDocNumberStores } from "@eristack/backseat/modules/doc-number/store";

registerDocNumberBackseat(api, { docNumber, basePath: "/doc-number" });
```

Full spine defaults: `@eristack/backseat` docs `modules/doc-number.md` and `@eristack/ai-knowledge#upgrading-eristack` §3.

