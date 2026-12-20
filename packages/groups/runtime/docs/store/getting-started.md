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
pnpm exec eristack-prisma schema sync @eristack/runtime/store/prisma/schema.prisma
pnpm prisma generate
```

```ts
import { createPrismaBackseatStore } from "@eristack/runtime/store/prisma";

const store = createPrismaBackseatStore(prisma);
```

Table `backseat_documents` (`collection`, `doc_id`, `payload`) matches the Drizzle adapter. `atomic()` uses `runInTransaction` — no separate sync-sqlite path.