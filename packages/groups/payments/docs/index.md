---
title: "@eristack/payments"
description: Group package for payment intents, Stripe/Xendit drivers, and Drizzle history — consume by subpath only.
---

# @eristack/payments

One member, one install. Import by subpath; there is no root export.

| Subpath | Purpose |
| --- | --- |
| `@eristack/payments/payment-manager` | `createPaymentManager`, drivers, webhooks |
| `@eristack/payments/payment-manager/*` | Stripe, Xendit, Drizzle, Express/REST, client, React, Zod, testing |

The former `@eristack/payment-manager/backseat` subpath is **dropped** (no replacement).

## Member docs

- [Payment manager](./payment-manager/index.md) — getting started, security, production wiring, database

## Skills

```bash
pnpm dlx @tanstack/intent@latest load @eristack/payments#payment-manager-core
pnpm dlx @tanstack/intent@latest load @eristack/payments#payment-manager-adapters
```