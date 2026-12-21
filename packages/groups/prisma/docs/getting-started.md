---
title: Getting started
description: Install Prisma 7, sync schema fragments, generate the client, openPrisma once, and wire package stores
---

# Getting started

## Install

```bash
pnpm add @eristack/prisma prisma @prisma/client
pnpm add @prisma/adapter-better-sqlite3   # local / tests
pnpm add @prisma/adapter-pg pg             # production Postgres
```

Peers: install only the driver adapter you deploy. `openPrisma` lazy-imports adapters.

## Schema folder

1. App-owned `prisma/schema/base.prisma` with `generator client` (`provider = "prisma-client"`, `output`) and `datasource db`.
2. Sync Eristack fragments:

```bash
pnpm exec eristack-prisma schema sync \
  @eristack/runtime/epoch/prisma/schema.prisma \
  --out prisma/schema \
  --provider postgresql
```

`…/schema.prisma` resolves to the matching `schema.<provider>.prisma` export when published. Use `--provider sqlite` for local SQLite tests.

3. `pnpm exec prisma generate` (uses app `prisma.config.ts`).

```ts
// prisma.config.ts
import { defineConfig } from "prisma/config";
import { eristackProdPostgresConfig } from "@eristack/prisma/schema";

export default defineConfig(eristackProdPostgresConfig("prisma/schema"));
```

## Boot once

```ts
import { PrismaClient } from "./prisma/generated/client.js";
import { openPrisma } from "@eristack/prisma";

export const databasePromise = openPrisma({ PrismaClient });

const { prisma, dialect, location, close } = await databasePromise;
```

Env matches `@eristack/drizzle`: `APP_DB_DIALECT`, `DATABASE_URL`, `SQLITE_PATH`.

Postgres `openPrisma` sets the session time zone to **UTC** on the default `@prisma/adapter-pg` pool (`options: -c timezone=UTC`), merged with any `pgPoolConfig.options` you pass. Disable with `pgSessionTimezoneUtc: false` if you intentionally manage session TZ elsewhere.

SQLite `openPrisma` passes `{ timestampFormat: "unixepoch-ms" }` as the **second** argument to `PrismaBetterSqlite3` so `DateTime` fields match Drizzle `integer` ms columns. Override with `sqliteTimestampFormat: "iso8601"` or supply your own adapter. If you construct `PrismaClient` yourself, set the same option.

### Store timestamp boundary

Use `@eristack/prisma` codecs — do not branch on driver internals in stores:

- `resolvePrismaTimestampKind(prisma, { mode, provider? })` — `"string"` for sqlite `iso`, else `"datetime"`.
- `resolvePrismaProvider(prisma, explicit?)` — reads generated client `prisma._activeProvider` when not passed.
- `toPrismaIsoTimestamp(iso, provider)` / `fromPrismaTimestamp(value)` for reads and writes.

Nullable JSON on Prisma sqlite/postgres: use **`DbNull`** for SQL `NULL` (not `JsonNull`).

## Wire adapters

```ts
import { createPrismaEpochStore } from "@eristack/runtime/epoch/prisma";

const epoch = createEpoch({ store: createPrismaEpochStore(prisma) });
```

Libraries never import your generated client — adapters take structural delegates on `prisma`.

## Migrations

Apps own `prisma migrate dev` / `deploy`. Do not run `db push` with data-loss flags in automation.

## Switching from Drizzle

Fragments `@@map` to the same tables/columns as `@eristack/*/drizzle` factories. You can point Prisma at an existing database and replace store wiring without renaming tables.