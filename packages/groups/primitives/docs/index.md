---
title: "@eristack/primitives"
description: Group package for money, time, measures, party fields, and calendars — consume by subpath only.
---

# @eristack/primitives

Eighteen members, one install. Import `@eristack/primitives/<member>` (and adapter subpaths such as `money/drizzle`, `timestamp/react/fields`). No root export.

| Subpath | Docs |
| --- | --- |
| `money`, `percent`, `fraction` | [money](./money/index.md), [percent](./percent/index.md), [fraction](./fraction/index.md) |
| `timestamp`, `business-calendar`, `fiscal-calendar` | [timestamp](./timestamp/index.md), [business-calendar](./business-calendar/index.md), [fiscal-calendar](./fiscal-calendar/index.md) |
| `uom`, `dimension`, `geo` | [uom](./uom/index.md), [dimension](./dimension/index.md), [geo](./geo/index.md) |
| Party | [address](./address/index.md), [phone](./phone/index.md), [email-address](./email-address/index.md), [person](./person/index.md), [contact](./contact/index.md) |
| Other | [checksum](./checksum/index.md), [entity-id](./entity-id/index.md), [currency-pair](./currency-pair/index.md), [payment-instrument](./payment-instrument/index.md) |

## Skills

```bash
pnpm dlx @tanstack/intent@latest load @eristack/primitives#money-amounts
pnpm dlx @tanstack/intent@latest load @eristack/primitives#timestamp-core
```

Member skills live under `skills/<skill>/` at the package root; load ids use `@eristack/primitives#<skill>`.