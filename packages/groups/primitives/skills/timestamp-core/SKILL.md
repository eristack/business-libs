---
name: timestamp-core
description: >
  Business timestamps with @eristack/primitives/timestamp: instant mode (UTC facts + IANA zone
  for local dates) and wall mode (local intent, DST-safe schedules). Use for
  transaction_date, posted_at, due_at, appointments — not raw Date timezone math.
metadata:
  type: core
  library: '@eristack/primitives/timestamp'
sources:
  - 'eristack/business-libs:packages/groups/primitives/timestamp/docs/getting-started.md'
---

# @eristack/primitives/timestamp — Core

This skill is the implementation. Topic pages are optional edge cases, not a required second load.

## API bodies — use `asInstant` first

When HTTP/JSON sends `TimestampJSON` (`kind: "wall"` or `"instant"`), normalize to a UTC fact with **`asInstant(json, entityTimezone)`**. Undefined input → `now(timezone)`.

**Failure mode:** `instantOf("2026-09-24T12:00:00", "Asia/Jakarta")` throws **`TimestampParseError`** (wall local has no offset) — not raw `Temporal.Instant requires a time zone offset`. Fix: `asInstant({ kind: "wall", local, timezone }, zone)` or `wallToInstantOnce(wallOf(local, zone))`.

```ts
import { asInstant, timestampToJSON } from "@eristack/primitives/timestamp";

const posted = asInstant(req.body.postedAt, "Asia/Jakarta");
timestampToJSON(posted);
```

## Pick the mode (required)

| User means | Mode | Constructor |
| --- | --- | --- |
| When it **happened** | `instant` | `instantOf(iso \| Date \| epochMs, timezone)` — ISO must be UTC `Z` or offset |
| When it **will happen** (local clock) | `wall` | `wallOf(localIso, timezone)` — local string **without** `Z`/offset |

Both require **IANA** `timezone` (`Asia/Jakarta`) — never bare `+07:00` as persisted zone.

## instant — facts

```ts
import { instantOf, toLocalDateString, compareInstant } from "@eristack/primitives/timestamp";

const posted = instantOf("2026-08-22T02:30:00Z", "Asia/Jakarta");
toLocalDateString(posted); // transaction_date label
compareInstant(a, b);
```

- `instant` = normalized UTC with `Z`.
- `timezone` = reporting calendar — does not change the instant.

## wall — schedules / due dates

```ts
import { wallOf, wallToInstantOnce } from "@eristack/primitives/timestamp";

const due = wallOf("2026-09-15T00:00:00", "Europe/Paris");
// List filters / due dates: compareWall, compareWallDates, sortWallClocks, isWallInRange, addWallDays — never `new Date(wall.local)`.
wallToInstantOnce(due); // single occurrence — do not replace wall storage
```

- `local` has **no** `Z` or offset.
- **Never** persist wall intent as one-time UTC only.
- DST: `TimestampGapError` / `TimestampOverlapError` unless `disambiguation: "earlier"|"later"`.

## Wire JSON

```ts
import { parseTimestamp, timestampToJSON, validateTimestampJSON } from "@eristack/primitives/timestamp";
```

`{ kind, instant|local, timezone }`.

## Do not

- `Date.getHours()` / server TZ for business dates.
- Store recurring "9am Paris" as fixed UTC.
- Mix modes without `kind` discriminant.
- Change `@eristack/business/doc-number` UTC policy — adjust `at` in app if needed.

## Adapters

SQL/HTTP: `@eristack/primitives/timestamp#timestamp-adapters` → `docs/adapters.md` (subpaths ship after core).


