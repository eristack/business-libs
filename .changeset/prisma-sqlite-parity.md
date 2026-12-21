---
"@eristack/prisma": patch
---

SQLite adapter uses `timestampFormat: "unixepoch-ms"` so Prisma and Drizzle can share one database file. Add timestamp codec helpers for ISO columns.
