---
"@eristack/payment-manager": patch
---

Drop `stripe` peer — apps inject the Stripe SDK client into `createStripePaymentDriver`.