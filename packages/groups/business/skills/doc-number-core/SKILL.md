---
name: doc-number-core
description: >
  Pure @eristack/business/doc-number: token patterns ({YYYY}/{YY}/{MM}/{DD}/{SEQ:n}),
  formatDocumentNumber, parseDocumentNumber, createDocNumber, registerFormat,
  updateFormat, listFormats, getFormatById, next, peekNext, preview, ResetPeriod,
  FormatStore, SequenceStore, Incrementer, memory stores. Use for document
  numbers without HTTP or Drizzle.
metadata:
  type: core
  library: '@eristack/business/doc-number'
sources:
  - 'eristack/business-libs:packages/capability/doc-number/docs/getting-started.md'
---

# @eristack/business/doc-number — Core

Business-only document number primitives. No HTTP or Drizzle in this entry.

## Setup

```ts
import { createDocNumber, formatDocumentNumber } from "@eristack/business/doc-number";
import {
  createMemoryFormatStore,
  createMemorySequenceStore,
} from "@eristack/business/doc-number/testing";

formatDocumentNumber({
  pattern: "INV-{YYYY}{MM}-{SEQ:5}",
  sequence: 42,
  at: new Date("2026-08-11T00:00:00.000Z"),
});

const docNumber = createDocNumber({
  formats: createMemoryFormatStore(),
  sequences: createMemorySequenceStore(),
});

await docNumber.registerFormat({
  entityKey: "invoice",
  pattern: "INV-{YYYY}{MM}-{SEQ:5}",
  reset: "monthly",
});

const next = await docNumber.next({ entityKey: "invoice" });
```

## Patterns

- Tokens: `{YYYY}`, `{YY}`, `{MM}`, `{DD}`, `{SEQ}` / `{SEQ:n}` (width 1–32)
- Exactly one SEQ token required
- Reset: `never` | `yearly` | `monthly` | `daily` → period keys `*`, `2026`, `2026-08`, `2026-08-11` (UTC default)
- Optional `timezone` on format (IANA, e.g. `Asia/Jakarta`) — `{YYYY}`/`periodKey` use that zone; omit for UTC
- Optional `scope` on `next()` / `peekNext()` — per-branch counters; `{SCOPE}` token in pattern
- Seed from issued numbers: `maxSequenceByPeriod(pattern, reset, docs, parse?)` → `Map<periodKey, max>` (one global max reuses older months)

## Custom incrementer

```ts
createDocNumber({
  formats,
  sequences, // optional; needed for peekNext
  incrementer: async ({ formatId, periodKey }) => myAllocator(formatId, periodKey),
});
```

When `incrementer` is set, it replaces `sequences.allocateNext`.

## Format ids

`registerFormat({ id })` takes an opaque string key: non-empty, trimmed, at most 64 characters. Omit `id` to keep the generated value (`idFactory`, default UUID v7). Invalid ids throw `FormatIdInvalidError` (`DOC_NUMBER_FORMAT_ID_INVALID`).

## Errors

- `InvalidPatternError`, `FormatIdInvalidError`, `ParseMismatchError`, `FormatNotFoundError`, `MissingDependencyError`

## Upgrading format ids

`doc_number_formats.id` is an app-supplied opaque text key on every dialect (max 64). Sequence row ids stay UUID v7. `doc_number_sequences.format_id` is already `text`.

Postgres databases created from the earlier schema-first tables still have `formats.id` as `uuid`. Convert in place:

```sql
ALTER TABLE doc_number_formats
  ALTER COLUMN id TYPE text USING id::text;

SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'doc_number_sequences'
  AND column_name = 'format_id';
```

If the table already used the older text schema, confirm `formats.id` is `text` and skip the `ALTER`. Rewrite format ids and `format_id` together only when the id values themselves change. Full notes: package doc `docs/doc-number/stores.md` § Upgrading format ids.

