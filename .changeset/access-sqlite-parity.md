---
"@eristack/access": patch
---

Prisma stores use `@eristack/prisma` ISO timestamp codecs on SQLite, an optional `provider` on the OAuth stores, UUID v7 fragment defaults, and no literal `null` for refresh `claims`. Cross-ORM SQLite integration tests cover both write directions and raw column shapes.