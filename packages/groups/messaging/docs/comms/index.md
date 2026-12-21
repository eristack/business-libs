---
title: Comms
description: Transactional email, SMS, and WhatsApp — SendGrid, Twilio, Postmark, and more.
---

# @eristack/messaging/comms

Headless **outbound messaging** for ERP apps: one hub, many vendor drivers, idempotent sends, append-only delivery events in SQL.

| Entry | Role |
| --- | --- |
| `@eristack/messaging/comms` | `createCommsHub`, `COMMS_PRESET_VENDOR_CATALOG` |
| `@eristack/messaging/comms/sendgrid` | Email |
| `@eristack/messaging/comms/postmark` | Email |
| `@eristack/messaging/comms/mailgun` | Email |
| `@eristack/messaging/comms/resend` | Email |
| `@eristack/messaging/comms/twilio` | SMS + WhatsApp |
| `@eristack/messaging/comms/vonage` | SMS |
| `@eristack/messaging/comms/meta-whatsapp` | WhatsApp Cloud API |
| `@eristack/messaging/comms/drizzle` | Messages + delivery events (Drizzle) |
| `@eristack/messaging/comms/prisma` | Messages + delivery events (Prisma) |
| `@eristack/messaging/comms/express` | `POST /send`, webhooks |

**Not** jwt-auth, **not** a template UI — your app owns copy, locale, and when to send.

## Compose with other service packages

| Need | Package |
| --- | --- |
| Who receives the message (logged-in user) | Your users table + [`@eristack/access/jwt-auth`](/docs/jwt-auth) |
| SSO instead of magic link | [`@eristack/access/oauth`](/docs/oauth/getting-started) → `issueTokens` |
| Payment receipt email | This package + [`@eristack/payments/payment-manager`](/docs/payments/payment-manager) events in your app |

## Docs map

| Page | Read when |
| --- | --- |
| [Getting started](./getting-started.md) | First send + Express |
| [Vendors](./vendors.md) | Pick SendGrid vs Twilio vs Meta |
| [Webhooks](./webhooks.md) | Delivery status callbacks |
| [Database](./database.md) | Drizzle tables |



