---
"@eristack/runtime": patch
---

epoch: add `conditionalGet` and `MASTER_CACHE_HEADERS`. The ETag combines epoch versions with a hash of the exact (post-redaction) body, answers 304 on a matching `If-None-Match`, and always sends `Vary: Authorization`.
