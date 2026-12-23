---
"@eristack/drizzle": patch
---

Add `@eristack/drizzle/child-delta`: persist document children by diffing previous and next rows (by id, parent plus key, or singleton) and writing only the inserts, updates and deletes. Row equality ignores object key order and parent keys compare as strings.
