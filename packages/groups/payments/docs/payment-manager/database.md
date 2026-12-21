---
title: Database
description: Drizzle or Prisma tables and columns for payment intents and gateway events.
---

# Database

## Tables

| Table | Purpose |
| --- | --- |
| `{prefix}_payment_intents` | Intent status, amount JSON, gateway refs, idempotency |
| `{prefix}_gateway_events` | Append-only webhook payloads |

Default prefix: `payment_manager`.

## Intent columns

| Column | Notes |
| --- | --- |
| `amount_json` | `Money.toJSON()` — string decimal + ISO currency |
| `metadata_json` | Optional string map for invoice ids, etc. |
| `client_secret` | Stripe Elements / action URL — treat as secret in transit only |
| `gateway_intent_id` | Indexed lookup for webhooks |

## Drizzle

```ts
import {
  createPaymentManagerTables,
  createDrizzlePaymentManagerStore,
} from "@eristack/payments/payment-manager/drizzle";

const tables = createPaymentManagerTables("pgsql", "payment_manager");
const store = createDrizzlePaymentManagerStore({ db, tables });
```

## Schema source

Canonical DDL lives in `schema/payment-manager.schema.ts`. Run `node packages/groups/schema/dist/cli.js generate --cwd packages/groups/payments` after edits (commits `src/payment-manager/drizzle/tables.generated.ts` and `prisma/payment-manager.{postgresql,sqlite}.prisma` — do not edit generated files by hand).

## Prisma

```bash
pnpm add @eristack/payments/payment-manager/prisma @eristack/prisma
pnpm exec eristack-prisma schema sync @eristack/payments/payment-manager/prisma/schema.postgresql.prisma --provider postgresql
pnpm exec prisma generate
```

```ts
import { createPrismaPaymentManagerStore } from "@eristack/payments/payment-manager/prisma";

const store = createPrismaPaymentManagerStore(prisma, { provider? });
```

`@@map` / `@map` match the Drizzle adapter (`payment_manager_payment_intents`, `amount_json`, …). Timestamps go through `@eristack/prisma` helpers; on **SQLite** iso columns are `String` (Drizzle+Prisma can share one file with `timestampFormat: "unixepoch-ms"` on the adapter). Ids default UUID v7. On **Postgres**, CI DDL parity; pick one migrator per database in production.
