# @eristack/payment-manager

## 0.1.4

### Patch Changes

- 598c6f6: Last release before the group-package migration. README now points to `@eristack/payments/payment-manager`.

## 0.1.3

### Patch Changes

- 301e021: Deprecate the /backseat subpath(s); they move with the group migration.
- 2dd8e5c: Drop `stripe` peer — apps inject the Stripe SDK client into `createStripePaymentDriver`.

## 0.1.2

### Patch Changes

- 2aeeb78: Remove `createMemoryPaymentDriver` and `createMemoryPaymentManagerStore` from root export; use `@eristack/payment-manager/testing` in tests.

## 0.1.1

### Patch Changes

- d2a6f24: Insert pending intent before gateway create; dedupe gateway webhook events.

## 0.1.0

### Minor Changes

- f7583c0: Initial alpha release: `createPaymentManager`, Stripe/Xendit drivers, Drizzle intents + gateway events, Express REST/webhooks, client/React, Backseat, memory testing helpers.
