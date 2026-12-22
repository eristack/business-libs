---
title: Sequencing
description: Reset periods, allocation, peeking, historical periods, and concurrency
sidebar_position: 5
---

# Sequencing

Rendering a string is the easy half. This page is about the integer: where it comes from, when it restarts, and what happens when two requests arrive at once.

## Reset periods and period keys

`reset` lives on the format record. It is turned into a `periodKey` at allocation time using calendar parts of the timestamp — **UTC by default**, or the format's IANA `timezone`:

| `reset` | `periodKey` for `2026-08-11T10:00:00Z` (UTC) | New counter when… |
| --- | --- | --- |
| `never` | `*` | Never |
| `yearly` | `2026` | UTC year rolls over |
| `monthly` | `2026-08` | UTC month rolls over |
| `daily` | `2026-08-11` | UTC day rolls over |

```ts
import { periodKeyFor } from "@eristack/business/doc-number";

periodKeyFor("never",   new Date("2026-08-11T10:00:00Z")); // "*"
periodKeyFor("yearly",  new Date("2026-08-11T10:00:00Z")); // "2026"
periodKeyFor("monthly", new Date("2026-08-11T10:00:00Z")); // "2026-08"
periodKeyFor("daily",   new Date("2026-08-11T10:00:00Z")); // "2026-08-11"
```

### IANA timezone (optional)

Register `timezone` on the format (or pass `timezone` on `next()` / `peekNext()`). `{YYYY}`, `{MM}`, `{DD}` tokens and the period key all use the same zone:

```ts
await doc.registerFormat({
  entityKey: "job",
  pattern: "JO/{YYYY}/{SEQ:5}",
  reset: "yearly",
  timezone: "Asia/Jakarta",
});

// 2026-12-31T17:00:00Z is already 2027-01-01 in Jakarta
await doc.next({ entityKey: "job", at: new Date("2026-12-31T17:00:00Z") });
// → JO/2027/00001, periodKey "2027"
```

Omit `timezone` to keep **UTC** behaviour from 0.3.x — existing apps do not shift periods.

Sequence rows are keyed by **`(formatId, periodKey, scope)`**. Default `scope` is `""` (company-wide). Pass `scope` on `next()` / `peekNext()` for per-branch counters without duplicating format rows:

```ts
await doc.next({ entityKey: "job", scope: "SUB" }); // JO/SUB/2026/00001
await doc.next({ entityKey: "job", scope: "JKT" }); // independent counter
```

Optional pattern token `{SCOPE}` renders the scope segment (slashes sanitized to `-`).

A reset therefore **opens a new row** rather than resetting an old one — last month's final value stays readable, which is exactly what an auditor asks for.

> **Pair the reset with the pattern.** `reset: "monthly"` wants `{MM}` (or `{DD}`) in the pattern; otherwise the rendered value repeats across months. `reset: "never"` wants no date tokens at all, or the date becomes decoration on a counter that keeps climbing.

## Allocation is 1-based

The first number in any bucket is **1**, never 0:

```ts
await docNumber.next({ entityKey: "invoice" }); // sequence: 1 → INV-202608-00001
await docNumber.next({ entityKey: "invoice" }); // sequence: 2 → INV-202608-00002
```

A `SequenceStore` starts a missing bucket at 1 (`peekNext` on an untouched bucket also returns 1, and `getCurrent` returns `null`). If you write your own store or incrementer, honour that: business users read `…-00000` as a bug.

## `next` vs `peekNext`

| | `next(input)` | `peekNext(input)` |
| --- | --- | --- |
| Advances the counter | **Yes** | No |
| Returns | `{ value, sequence, periodKey, formatId, entityKey, pattern, scope }` | `{ value, sequence, periodKey }` |
| Works with a custom `incrementer` | Yes | **No** — requires a `SequenceStore` |
| Safe to call from a settings screen | No | Yes |
| Stable | It is *yours* | A hint that another request may take first |

```ts
const preview = await docNumber.peekNext({ entityKey: "invoice" });
// show "Next invoice: INV-202608-00007" in the UI

const issued = await docNumber.next({ entityKey: "invoice" });
// persist issued.value on the document
```

Both resolve the active format first and throw `FormatNotFoundError` when there is none.

> **Never persist a peeked value.** Peek is for display. Between the peek and the save, a concurrent request can consume that integer, and you would write a duplicate. Allocate with `next()` inside the same transaction as the insert.

### Why `peekNext` needs a store

`Incrementer` is a single function whose only capability is "give me the next integer" — allocation and read are the same call. There is no way to look without touching. So:

```ts
createDocNumber({ formats, incrementer });
// next()     → OK
// peekNext() → MissingDependencyError:
//   "createDocNumber requires sequences (SequenceStore) for peekNext
//    (custom incrementer does not support peek)"
```

Supply both when you want Redis-speed allocation *and* a preview:

```ts
createDocNumber({ formats, sequences, incrementer });
// next()     → incrementer (takes precedence)
// peekNext() → sequences.peekNext
```

Be aware that the two counters are then independent unless your incrementer also writes back to the store. Treat the peek as approximate, or accept the mismatch knowingly.

## Historical periods and backfills

Pass `at` to allocate inside a past bucket:

```ts
await docNumber.next({
  entityKey: "invoice",
  at: new Date("2026-07-31T12:00:00Z"),
});
// periodKey "2026-07" — resumes July's counter, current month untouched
```

This is the mechanism for:

- **Imports** — replaying legacy documents in their original months
- **Late postings** — a document dated to a period that is still open
- **Deterministic tests** — the same `at` always yields the same rendered value for a given sequence

The date tokens and the period key come from the same instant, so a July `at` produces both `2026-07` and `INV-202607-…`. There is no way for them to disagree.

## Scoped sequences (branch / warehouse)

Sequence rows are keyed by **`(format_id, period_key, scope)`** — the library does not ship branch or warehouse tables. Apps pass an opaque **`scope`** string on `next()` / `peekNext()`:

| App concept | Example `scope` | Pattern |
| --- | --- | --- |
| Global (default) | omit / `""` | One counter per format + period |
| Branch | `"branch:SUB"` | `INV-SUB-{YYYY}-{SEQ:4}` |
| Warehouse | `"wh:JKT-01"` | Separate PO series per site |

```ts
await docNumber.registerFormat({
  entityKey: "invoice",
  pattern: "INV-{SCOPE}-{YYYY}-{SEQ:5}",
  reset: "yearly",
});

await docNumber.next({ entityKey: "invoice", scope: "branch:SUB" });
await docNumber.next({ entityKey: "invoice", scope: "branch:HQ" });
// independent counters — same format, different scope column
```

Register one format; vary **`scope`** at allocation time. Do not register duplicate formats per branch unless patterns genuinely differ.

> **Backfills do not reorder.** Allocating into July after August already started appends to July's bucket at whatever value it reached. If a legacy series must keep its exact numbers, write the values directly and then seed the counter — do not try to replay them through `next()`.

## Concurrency and gaps

### What each store guarantees

| Store | Mechanism | Safe across processes |
| --- | --- | --- |
| `createMemorySequenceStore` | In-process async mutex serialising `allocateNext` | **No** |
| `createDrizzleSequenceStore` / `createAtomicDocNumberIncrementer` | One `INSERT … ON CONFLICT DO UPDATE … RETURNING` on `(format_id, period_key, scope)` | **Yes** (Postgres production, SQLite tests) |
| Custom `incrementer` (Redis `INCR`, DB sequence) | Whatever the backend guarantees | Usually yes |

`createAtomicDocNumberIncrementer({ dialect, db, table })` is the same upsert the Drizzle store uses for `allocateNext`. Pass it as `incrementer` when you want allocation without going through the store, or keep the store (it already calls this incrementer). After importing historical documents, seed the counter from issued numbers with `raiseDocNumberSequence(options, { formatId, periodKey, scope? }, min)` — it never lowers an existing value. `maxSequenceByPeriod(pattern, reset, docs, parse?)` groups those issued numbers by period so a July max cannot leak into August.

The Drizzle helpers use the `db` you handed them, so your app still decides the transaction boundary around document insert + allocation:

```ts
import {
  createAtomicDocNumberIncrementer,
  raiseDocNumberSequence,
} from "@eristack/business/doc-number/drizzle";
import { maxSequenceByPeriod, parseDocumentNumber } from "@eristack/business/doc-number";

const incrementer = createAtomicDocNumberIncrementer({
  dialect: "pgsql",
  db,
  table: docNumberSequences,
});

const maxByPeriod = maxSequenceByPeriod(
  format.pattern,
  format.reset,
  issuedDocs,
  parseDocumentNumber,
);
await raiseDocNumberSequence(
  { dialect: "pgsql", db, table: docNumberSequences },
  { formatId: format.id, periodKey: "2026-08" },
  maxByPeriod.get("2026-08") ?? 0,
);
```

If you still wrap allocation in a transaction that locks the row:

```ts
await db.transaction(async (tx) => {
  await tx.execute(
    sql`SELECT current_value FROM doc_number_sequences
        WHERE format_id = ${formatId} AND period_key = ${periodKey}
        FOR UPDATE`,
  );

  const number = await docNumberFor(tx).next({ entityKey: "invoice" });
  await tx.insert(invoices).values({ ...input, number: number.value });
});
```

The unique index on `(format_id, period_key, scope)` means the concurrent-insert race for a brand-new bucket ends as a constraint violation rather than two rows — retry once and the second caller reads the row that won. Full SQL, including a `MySQL` variant, is in [Stores & Drizzle](./stores.md#concurrency-recipe).

### Gaps are normal

A number is consumed the moment `allocateNext` returns. If the surrounding transaction rolls back — validation failure, payment declined, a crash — that integer is never used and the series has a hole.

| Requirement | Approach |
| --- | --- |
| "Numbers must be unique and roughly ordered" | Default behaviour; ignore gaps |
| "Numbers must be gapless" (some tax regimes) | Allocate inside the same transaction as the document insert, keep that transaction short, and never pre-allocate for drafts |
| "Drafts get a number too" | Use a separate `entityKey` for drafts (`invoice:draft`) and allocate the real number on posting |

Gapless-by-construction is a business decision with a throughput cost: it means serialising every document creation on one row lock. Decide it explicitly rather than discovering it in an audit.

## Inspecting counters

```ts
const store = createDrizzleSequenceStore({ dialect: "pgsql", db, table });

await store.getCurrent({ formatId, periodKey: "2026-08" }); // 42 | null (bucket untouched)
await store.peekNext({ formatId, periodKey: "2026-08" });   // 43 (or 1 when null)
```

`getCurrent` distinguishing `null` from `0` is what lets an admin screen say "no numbers issued yet this month" instead of a misleading zero.

## Next steps

- [Stores & Drizzle](./stores.md) — tables, dialects, locking recipe
- [Recipes](./recipes.md) — a Redis incrementer end to end
- [Concepts](./concepts.md) — how the pieces relate

