---
"@eristack/runtime": patch
---

Prisma idempotency, outbox, and epoch stores use `@eristack/prisma` timestamp helpers and optional `provider` for exact SQLite iso text parity with Drizzle; cross-ORM sqlite tests; docs/skills updated for shareable sqlite and UUID v7.