---
"@eristack/schema": patch
---

Default generated id columns to inline UUID v7 (Drizzle) and `@default(uuid(7))` (Prisma). SQLite Prisma fragments mirror Drizzle physical storage (ISO timestamps as `String`, date/epoch-ms as `DateTime` stored as unix ms). Add `compareSqliteInterop` and `eristack-schema parity --sqlite`.
