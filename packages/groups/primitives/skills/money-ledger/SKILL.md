---
name: money-ledger
description: >
  Round at ledger boundaries, allocate without losing cents, convert with
  app-supplied FX rates, and serialize Money as JSON decimal strings in
  @eristack/primitives/money. Use for invoices, payment splits, multi-currency reporting,
  Rounding.currencyDefault, allocate, Conversion.of, moneyToJSON.
metadata:
  type: core
  library: '@eristack/primitives/money'
sources:
  - 'eristack/business-libs:packages/groups/primitives/money/docs/getting-started.md'
---

# @eristack/primitives/money — Ledger Boundaries

Round before post/persist/display. Allocate so parts always sum to the original. Supply your own FX rates. Serialize amounts as decimal strings.

## Setup

```ts
import { Conversion, Money, Rounding } from "@eristack/primitives/money";

import { Discount, Money, Rounding, Tax } from "@eristack/primitives/money";

const round = Rounding.currencyDefault();
const line = Money.of("149.70", "USD");
const net = line.with(Discount.ofPercent("5")).with(round);
const tax = net.with(Tax.onExclusive("11")).with(round);
const total = Money.sum([net, tax]).with(round);
```

## Core Patterns

### Currency-default rounding

```ts
import { Money, Rounding } from "@eristack/primitives/money";

const raw = Money.of("19.99", "USD").multiply("0.07"); // 1.3993
const tax = raw.with(Rounding.currencyDefault()); // 1.40

amount.roundTo(2, "HALF_UP");
amount.with(Rounding.of(0, "DOWN"));
```

Default mode is `HALF_EVEN` (banker's rounding). Modes: `UP`, `DOWN`, `CEILING`, `FLOOR`, `HALF_UP`, `HALF_DOWN`, `HALF_EVEN`, `UNNECESSARY`.

### Allocate without losing cents

```ts
const total = Money.of("10.00", "USD");
const [a, b, c] = total.allocate(3);
// 3.34 + 3.33 + 3.33 === 10.00

const payment = Money.of("1000.00", "USD");
const shares = payment.allocateByRatios([250, 400, 350]);
```

Uses largest-remainder allocation on currency-rounded amounts.

### App-supplied FX conversion

```ts
import { Conversion, Money, Rounding } from "@eristack/primitives/money";

const local = Money.of("1500000", "IDR");
// Quote-per-base FX: resolveQuotePerBaseForWallDate("USD","IDR", orderDate, periods) then convertAtQuotePerBase(usd, rate, "IDR") — string rates only
const reporting = local
  .with(Conversion.of({ base: "IDR", term: "USD", factor: "0.000067" }))
  .with(Rounding.currencyDefault("USD"));
```

`factor` means `term = base * factor`. The library does not fetch market rates.

### JSON for APIs and persistence

```ts
import { Money, moneyFromJSON, moneyToJSON } from "@eristack/primitives/money";

const money = Money.of("19.99", "USD");
const json = moneyToJSON(money); // { currency: "USD", amount: "19.99" }
const restored = moneyFromJSON(json);
// Money.toJSON() / JSON.stringify(money) emit the same shape
```

## Common Mistakes

### CRITICAL Split with plain divide

Wrong:

```ts
const share = Money.of("10.00", "USD").divide(3);
```

Correct:

```ts
const [a, b, c] = Money.of("10.00", "USD").allocate(3);
```

Plain division drops remainder cents; `allocate` / `allocateByRatios` always sum back to the original.

```ts
const [a, b, c] = Money.of("10.00", "USD").allocate(3);
// remainder cent goes to earliest parts — a + b + c === original

const [x, y] = Money.of("100.00", "USD").allocateByRatios([1, 2]);
// 33.33 + 66.67 style splits without drift
```

### HIGH Expect library to fetch FX rates

Wrong:

```ts
Money.of("100", "USD").convertTo("IDR");
```

Correct:

```ts
import { Conversion, Money } from "@eristack/primitives/money";

Money.of("100", "USD").with(
  Conversion.of({
    base: "USD",
    term: "IDR",
    factor: "15000",
    timestamp: new Date("2026-01-15"),
  }),
);
```

Your app owns treasury tables / bank feeds / manual rates.

### CRITICAL Serialize amount as JSON number

Wrong:

```ts
const payload = { currency: "USD", amount: 19.99 };
```

Correct:

```ts
const payload = Money.of("19.99", "USD").toJSON();
// { currency: "USD", amount: "19.99" }
```

Wire format uses a decimal string so transit never corrupts money via binary float.

SQL columns and HTTP: load `money-adapters` (one file, `docs/wiring-production.md`).

## See also

- `money-amounts` — constructors, same-currency arithmetic, comparisons

