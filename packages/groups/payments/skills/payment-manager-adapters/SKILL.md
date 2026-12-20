---
name: payment-manager-adapters
description: >
  @eristack/payments/payment-manager adapters: drizzle + prisma stores, express
  createPaymentManagerRouter, stripe/xendit drivers, client, react hooks.
metadata:
  type: adapters
  library: "@eristack/payments"
sources:
  - "eristack/business-libs:packages/groups/payments/docs/payment-manager/database.md"
  - "eristack/business-libs:packages/groups/payments/docs/payment-manager/wiring-production.md"
---

# Payment manager adapters

## Drizzle store

```ts
import {
  createPaymentManagerTables,
  createDrizzlePaymentManagerStore,
} from "@eristack/payments/payment-manager/drizzle";

const tables = createPaymentManagerTables("pgsql", "payment_manager");
const store = createDrizzlePaymentManagerStore({ db, tables });
```

## Prisma store

```ts
import { createPrismaPaymentManagerStore } from "@eristack/payments/payment-manager/prisma";
// eristack-prisma schema sync @eristack/payments/payment-manager/prisma/schema.prisma

const store = createPrismaPaymentManagerStore(prisma);
```

## Express

```ts
import { createPaymentManagerRouter } from "@eristack/payments/payment-manager/express";

app.use("/payments", requireAuth, createPaymentManagerRouter({ paymentManager }));
```

Stripe webhooks need raw body on the webhook route — see `docs/security.md`.

## Client + React

```ts
import { createPaymentManagerClient } from "@eristack/payments/payment-manager/client";
import { useCreatePaymentIntent, usePaymentIntent } from "@eristack/payments/payment-manager/react";

const client = createPaymentManagerClient({
  baseUrl: "/api/payments",
  headers: { Authorization: `Bearer ${token}` },
});
```

## Xendit

```ts
import { createXenditPaymentDriver } from "@eristack/payments/payment-manager/xendit";
```

Supply `createPaymentRequest` wrapping your Xendit REST calls; verify via `x-callback-token`.


