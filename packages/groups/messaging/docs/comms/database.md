---
title: Database
description: Drizzle or Prisma tables for messages and delivery events.
---

# Database

## Drizzle (query-first)

```ts
import { createCommsTables, createDrizzleCommsStore } from "@eristack/messaging/comms/drizzle";

const tables = createCommsTables("pgsql", "comms");
const store = createDrizzleCommsStore({ db, tables });
```

Table DDL is defined in `schema/comms.schema.ts` and generated into `src/comms/drizzle/tables.generated.ts`. Run `eristack-schema generate` in this package after editing definitions (do not hand-edit generated files).

## Prisma (ORM-first)

```bash
pnpm add @eristack/messaging/comms/prisma @eristack/prisma
pnpm exec eristack-prisma schema sync @eristack/messaging/comms/prisma/schema.sqlite.prisma
pnpm exec eristack-prisma schema sync @eristack/messaging/comms/prisma/schema.postgresql.prisma --provider postgresql
pnpm exec prisma generate
```

```ts
import { createPrismaCommsStore } from "@eristack/messaging/comms/prisma";

const store = createPrismaCommsStore(prisma);
```

Published fragments: `schema.sqlite.prisma` and `schema.postgresql.prisma` (generated from the same definitions). `createPrismaCommsStore(prisma, { provider? })` uses `@eristack/prisma` timestamp helpers. On SQLite, iso timestamps are `String` (shareable with Drizzle on one file); Postgres uses `DateTime @db.Timestamptz`. Primary keys default to UUID v7.

Table and column names (`comms_messages`, `idempotency_key`, …) match the Drizzle adapter — migrate between ORMs without renames. App schema owns `generator` / `datasource`; this package ships model fragments only.

| Table | Purpose |
| --- | --- |
| `comms_messages` | One row per idempotent send (`vendor` + `idempotency_key` unique) |
| `comms_delivery_events` | Append-only webhook / status audit |

Message statuses: `queued`, `sent`, `delivered`, `failed`, `bounced`.

Unit tests: `@eristack/messaging/comms/testing` memory store. SQL path: `tests/comms/drizzle.integration.test.ts` and `tests/comms/prisma.integration.test.ts` (integration profile).