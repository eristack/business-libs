---
name: payment-instrument-core
description: >
  @eristack/primitives/payment-instrument token-safe card/debit display + gateway refs.
  CardPan is transient; toPersistable for Drizzle. Use before payment-manager
  or when modeling saved payment methods — never store PAN/CVV in SQL.
metadata:
  type: core
  library: "@eristack/primitives/payment-instrument"
sources:
  - "eristack/business-libs:packages/groups/primitives/payment-instrument/docs/getting-started.md"
---

# Payment instrument (primitive)

```ts
import { toPersistable, CardPan } from "@eristack/primitives/payment-instrument";
```

- **`toPersistable`** — `{ display, gateway }` safe for Postgres
- **`CardPan.parse`** — Luhn in browser; **never** POST full PAN to your API
- **`@eristack/primitives/payment-instrument/express`** — `createRejectRawPanMiddleware()`
- **`/zod`** — `persistablePaymentInstrumentSchema`
- Checkout/intents/webhooks → **`@eristack/payments/payment-manager`** — load `payment-manager-core` after this skill for Stripe/Xendit

Security: `docs/security.md` — PCI scope reduction, not certification.


