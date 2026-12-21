---
"@eristack/runtime": patch
---

Qualify Postgres schema in data-grid Prisma raw decimal SQL via `current_schema()` so `$queryRawUnsafe` lists work outside `public`.