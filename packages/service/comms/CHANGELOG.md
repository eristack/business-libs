# @eristack/comms

## 0.1.4

### Patch Changes

- 598c6f6: Last release before the group-package migration. README now points to `@eristack/messaging/comms`.

## 0.1.3

### Patch Changes

- ff376c3: Remove `createMemoryCommsStore` and `createMemoryCommsDriver` from root export; use `@eristack/comms/testing` in tests.

## 0.1.2

### Patch Changes

- d2a6f24: Claim queued message before vendor send; dedupe delivery webhook events.

## 0.1.1

### Patch Changes

- 4c501b9: Add Resend email driver (`@eristack/comms/resend`, `createResendEmailDriver`).

## 0.1.0

### Minor Changes

- 33fd501: Initial alpha: createCommsHub with SendGrid, Postmark, Mailgun, Twilio (SMS/WhatsApp), Vonage SMS, Meta WhatsApp drivers; idempotent sends; Drizzle messages + delivery events; Express send and webhooks.
