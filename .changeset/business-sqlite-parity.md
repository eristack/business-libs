---
"@eristack/business": patch
---

Prisma stores align with Drizzle SQLite physical layout (date `DateTime` ms, ISO/text columns byte-identical). Sequence ids default to `generatePrismaEntityId` (UUID v7). Cross-ORM SQLite tests assert port parity and raw column types both ways per area.