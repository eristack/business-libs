---
"@eristack/runtime": patch
---

Fix Drizzle data-grid list SQL: honor embedded cursor `page` in `fromSearch`, and cast decimal/money columns for numeric filter/sort on SQLite/MySQL/Postgres.