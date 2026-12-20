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

## Prisma (ORM-first)

```bash
pnpm add @eristack/messaging/comms/prisma @eristack/prisma
eristack-prisma schema sync @eristack/messaging/comms/prisma/schema.prisma
pnpm exec prisma generate
```

```ts
import { createPrismaCommsStore } from "@eristack/messaging/comms/prisma";

const store = createPrismaCommsStore(prisma);
```

Table and column names (`comms_messages`, `idempotency_key`, …) match the Drizzle adapter — migrate between ORMs without renames. App schema owns `generator` / `datasource`; this package ships model fragments only.

| Table | Purpose |
| --- | --- |
| `comms_messages` | One row per idempotent send (`vendor` + `idempotency_key` unique) |
| `comms_delivery_events` | Append-only webhook / status audit |

Message statuses: `queued`, `sent`, `delivered`, `failed`, `bounced`.

Unit tests: `@eristack/messaging/comms/testing` memory store. SQL path: `tests/comms/drizzle.integration.test.ts` and `tests/comms/prisma.integration.test.ts` (integration profile).

