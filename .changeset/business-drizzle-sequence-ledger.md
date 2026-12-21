---
"@eristack/business": patch
---

Make doc-number Drizzle sequence allocation atomic via upsert-increment; raise hash-chained-ledger sequence contention retries for concurrent SQLite appends.