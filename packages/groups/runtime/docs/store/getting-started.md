---
title: Getting started
description: Horizon B Backseat document store — Drizzle or Prisma persistence for workshop mirrors
---

# Getting started

`@eristack/runtime/store` implements the Backseat `BackseatStore` port for server-side workshop mirrors (Horizon B).

## Drizzle

```ts
import {
  createBackseatDocumentTables,
  createDrizzleBackseatStore,
} from "@eristack/runtime/store/drizzle";

const tables = createBackseatDocumentTables("pgsql");
const store = createDrizzleBackseatStore({ db, tables, dialect: "pgsql" });
```

SQLite `atomic()` needs `runSyncTransaction` + `sqlite` (see skill).

## Prisma

```bash
pnpm add @eristack/prisma
pnpm exec eristack-prisma schema sync @eristack/runtime/store/prisma/schema.sqlite.prisma
pnpm exec eristack-prisma schema sync @eristack/runtime/store/prisma/schema.postgresql.prisma --provider postgresql
pnpm prisma generate
```

```ts
import { createPrismaBackseatStore } from "@eristack/runtime/store/prisma";

const store = createPrismaBackseatStore(prisma);
```

Table DDL is defined in `schema/store.schema.ts` and generated into `src/store/drizzle/tables.generated.ts` and `prisma/store.{postgresql,sqlite}.prisma`. Table `backseat_documents` matches the Drizzle adapter. `atomic()` uses `runInTransaction` — no separate sync-sqlite path.