---
title: Getting started
description: Define a fiscal calendar, resolve posting dates to periods, and guard closed periods.
---

# Getting started

Define a fiscal calendar, resolve posting dates to periods, and guard closed periods.

## Install

```bash
pnpm add @eristack/fiscal-calendar @eristack/timestamp
```

## Calendar-year bootstrap (cashbook)

Twelve open months per year without hand-rolling period rows:

```ts
import {
  createCalendarYearCalendar,
  findPeriodForDate,
  PeriodMissingError,
  PERIOD_MISSING_CODE,
} from "@eristack/primitives/fiscal-calendar";

const calendar = createCalendarYearCalendar({
  id: "household",
  timezone: "Asia/Jakarta",
  years: [2025, 2026, 2027],
});
```

Map `PeriodMissingError` (`PERIOD_MISSING_CODE`) in Express via `@eristack/runtime/store/express` or your app mapper.

## Minimal calendar

```ts
import {
  createFiscalCalendar,
  findPeriodForDate,
  assertPeriodOpen,
} from "@eristack/primitives/fiscal-calendar";
import { wallOf } from "@eristack/primitives/timestamp";

const calendar = createFiscalCalendar({
  id: "co-a",
  timezone: "Asia/Jakarta",
  years: [
    {
      year: 2026,
      periods: [
        {
          id: "2026-p01",
          fiscalYear: 2026,
          periodNumber: 1,
          start: "2026-01-01",
          end: "2026-01-31",
          status: "open",
        },
        {
          id: "2026-p02",
          fiscalYear: 2026,
          periodNumber: 2,
          start: "2026-02-01",
          end: "2026-02-28",
          status: "closed",
        },
      ],
    },
  ],
});

const postingDate = wallOf("2026-01-15T10:00:00", "Asia/Jakarta");
const period = findPeriodForDate(calendar, postingDate);
assertPeriodOpen(period!); // throws FiscalCalendarError if closed
```

`createFiscalCalendar` validates **non-overlapping** periods within each fiscal year. Overlaps throw `FiscalCalendarError` at bootstrap.

## List open periods

```ts
import { listPeriods } from "@eristack/primitives/fiscal-calendar";

const openIn2026 = listPeriods(calendar, { fiscalYear: 2026, status: "open" });
```

## Zod on APIs

```ts
import { fiscalCalendarSchema } from "@eristack/primitives/fiscal-calendar/zod";

const body = fiscalCalendarSchema.parse(req.body);
const calendar = createFiscalCalendar(body);
```

## Production path

1. Store `FiscalCalendarDefinition` (or per-year rows) in Drizzle — app owns migrations and period close UI.
2. Load calendar at request time or cache per company; call `createFiscalCalendar` once after load to validate structure.
3. On journal/invoice post: `wallOf(postingDateLocal + "T00:00:00", calendar.timezone)` → `findPeriodForDate` → `assertPeriodOpen`.
4. Period **close** HTTP action: `@eristack/business/doc-transitions` `lockGraph` on a `fiscal-period` entity; handler sets `status: "closed"` in DB. See [Periods & status](./periods-and-status.md).

## Next

- [Concepts](./concepts.md) — FiscalDate and wall boundaries
- [Periods & status](./periods-and-status.md) — close workflow with lockGraph
- [Recipes](./recipes.md) — posting guard and admin close



