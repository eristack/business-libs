---
title: "@eristack/messaging"
description: Group package for outbound email/SMS/WhatsApp and logic-free email templates — consume by subpath only.
---

# @eristack/messaging

Two members, one install. Import by subpath; there is no root export.

| Subpath | Purpose |
| --- | --- |
| `@eristack/messaging/comms` | Idempotent `createCommsHub`, vendor catalog |
| `@eristack/messaging/comms/*` | Vendor drivers, Drizzle store, Express/REST, Zod |
| `@eristack/messaging/email-template` | `renderEmailTemplate`, `extractTemplateKeys` |

## Member docs

- [Comms](./comms/index.md) — getting started, vendors, webhooks, database
- [Email template](./email-template/index.md) — {{var}} rendering paired with comms sends

## Skills

```bash
pnpm dlx @tanstack/intent@latest load @eristack/messaging#comms-core
pnpm dlx @tanstack/intent@latest load @eristack/messaging#comms-adapters
pnpm dlx @tanstack/intent@latest load @eristack/messaging#email-template-core
```