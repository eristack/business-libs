---
title: Payment instrument
description: Token-safe card display and gateway refs — PAN transient only, PCI-minded guards.
---

# @eristack/primitives/payment-instrument

Primitive **payment instrument** values — credit/debit **display** and **gateway tokens**, not primary account numbers.

## Hard rules

- **Never persist PAN or CVV** through this library — `CardPan` is transient; `toPersistable()` only returns token + display.
- **Checkout and webhooks** — `@eristack/payments/payment-manager` owns intents, PSP drivers, and gateway event history; this package models what may live in Postgres after tokenization.

## Exports

| Import | Role |
| --- | --- |
| `@eristack/primitives/payment-instrument` | `toPersistable`, `CardPan`, PAN detect, gateway ref types |
| `@eristack/primitives/payment-instrument/zod` | `persistablePaymentInstrumentSchema` |
| `@eristack/primitives/payment-instrument/express` | `createRejectRawPanMiddleware` |

## Typical stack

```text
Browser PSP.js → your API stores toPersistable() → charge via payment-manager + saved tokenId
```

## Compose with sibling packages

| Need | Package |
| --- | --- |
| Charge intents + webhooks | [`@eristack/payments/payment-manager`](/docs/payments/payment-manager/getting-started) |
| Line totals on invoices | [`@eristack/primitives/money`](/docs/money) + [`@eristack/business/qups`](/docs/qups) |
| PAN rejection middleware | `createRejectRawPanMiddleware` on Express before payment routes |

Next: [Getting started](./getting-started.md) · [Security & PCI scope](./security.md)



