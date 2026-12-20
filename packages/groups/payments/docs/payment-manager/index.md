---
title: Payment Manager
description: Headless payment intents, Stripe/Xendit drivers, webhooks, Drizzle history.
---

# @eristack/payments/payment-manager

Service-layer orchestration for **payment intents**: create charges at a PSP, persist status + idempotency keys, verify webhooks, append gateway events. Amounts use **`@eristack/primitives/money`** JSON (`{ currency, amount }` strings). Saved cards use **`@eristack/primitives/payment-instrument`** in your app tables — not this package.

| Entry | Use |
| --- | --- |
| `@eristack/payments/payment-manager` | `createPaymentManager`, memory driver (tests) |
| `@eristack/payments/payment-manager/stripe` | `createStripePaymentDriver` |
| `@eristack/payments/payment-manager/xendit` | `createXenditPaymentDriver` |
| `@eristack/payments/payment-manager/drizzle` | Tables + `createDrizzlePaymentManagerStore` |
| `@eristack/payments/payment-manager/prisma` | `createPrismaPaymentManagerStore` + schema fragment |
| `@eristack/payments/payment-manager/express` | `createPaymentManagerRouter` |
| `@eristack/payments/payment-manager/client` | `createPaymentManagerClient` |
| `@eristack/payments/payment-manager/react` | `usePaymentIntent`, `useCreatePaymentIntent` |

**Production default:** Drizzle store + real Stripe or Xendit driver. **Tests only:** `@eristack/payments/payment-manager/testing` memory store/driver.

**Required peer:** `@eristack/primitives/money` — all intent amounts are `{ currency, amount }` JSON strings.

## Compose with sibling packages

| Need | Package |
| --- | --- |
| Saved card display + PSP token rows | [`@eristack/primitives/payment-instrument`](/docs/payment-instrument/getting-started) |
| Invoice line amounts | [`@eristack/primitives/money`](/docs/money) + [`@eristack/business/qups`](/docs/qups) |
| Receipt / failed-payment email | [`@eristack/messaging/comms`](/docs/comms/getting-started) (your app triggers after webhook) |
| Authenticated checkout API | [`@eristack/access/jwt-auth`](/docs/jwt-auth) guard on `/payments/*` |

Next: [Getting started](./getting-started.md) · [Security](./security.md) · [Production wiring](./wiring-production.md)




