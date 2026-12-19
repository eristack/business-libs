---
name: payment-manager-core
description: >
  Pure @eristack/payments/payment-manager: createPaymentManager, PaymentDriver, idempotency,
  webhook handleWebhook, Money JSON amounts. Memory driver tests only.
metadata:
  type: core
  library: "@eristack/payments"
sources:
  - "eristack/business-libs:packages/groups/payments/docs/payment-manager/getting-started.md"
---

# Payment manager core

## Defaults

- **Production:** Drizzle `payment_manager_*` tables + Stripe or Xendit driver — never `createMemory*` in prod.
- **Peer:** `@eristack/primitives/money` (^0.3.0) — required; install alongside payment-manager.
- Amounts: `{ currency, amount }` strings via `@eristack/primitives/money` — no JS float literals.
- Saved cards: `@eristack/primitives/payment-instrument` tokens in app tables — not PAN in intents.

## Minimal wiring

```ts
import { createPaymentManager } from "@eristack/payments/payment-manager";
import { createStripePaymentDriver } from "@eristack/payments/payment-manager/stripe";
import {
  createDrizzlePaymentManagerStore,
  createPaymentManagerTables,
} from "@eristack/payments/payment-manager/drizzle";

const paymentManager = createPaymentManager({
  store: createDrizzlePaymentManagerStore({
    db,
    tables: createPaymentManagerTables("pgsql"),
  }),
  drivers: {
    stripe: createStripePaymentDriver({ stripe, webhookSecret }),
  },
});
```

## Idempotency

```ts
await paymentManager.createIntent({
  gateway: "stripe",
  idempotencyKey: `inv-${invoiceId}`,
  amount: { currency: "USD", amount: "100.00" },
});
```

## Webhooks

```ts
await paymentManager.handleWebhook({
  gateway: "stripe",
  rawBody, // Buffer for Stripe
  headers: { get: (n) => req.headers[n] ?? null },
});
```

## Tests only

```ts
import {
  createMemoryPaymentDriver,
  createMemoryPaymentManagerStore,
} from "@eristack/payments/payment-manager/testing";
```

Load `payment-manager-adapters` for Express, client, React, and Backseat.


