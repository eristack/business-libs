---
"@eristack/business": patch
---

doc-number: add `createAtomicDocNumberIncrementer` and `raiseDocNumberSequence` on `@eristack/business/doc-number/drizzle` (one-statement upsert allocation, safe under concurrent callers) and `maxSequenceByPeriod` on `@eristack/business/doc-number` for seeding counters from issued numbers.
