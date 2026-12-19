# @eristack/money

## 0.3.8

### Patch Changes

- 598c6f6: Last release before the group-package migration. README now points to `@eristack/primitives/money`.

## 0.3.7

### Patch Changes

- f8eb918: The money adapters skill points at wiring-production only, instead of a separate doc per subpath.
- 1665f2c: Amount and ledger skills keep the examples inline and stop pointing at a separate doc per topic.

## 0.3.6

### Patch Changes

- 068a2a1: 3ss A6: resolveQuotePerBaseForWallDate for inclusive wall-period FX masters (lookup only, no feed).

## 0.3.5

### Patch Changes

- d69c4b5: Add `@eristack/money/react/fields` headless `useMoneyField`.

## 0.3.4

### Patch Changes

- 66b0029: Add `formatFixed` / `toDisplayString` (scale padding without `Number()` on amounts) and FX helpers `pickRate`, `invertFactor`, `convertAt`, `convertAtViaPivot`, `MissingFxRateError`.

## 0.3.3

### Patch Changes

- b793eed: Export decimal compare helpers, Money.format hook, FX asOf metadata, and rejectJsonNumberMoneyBody middleware.

## 0.3.2

### Patch Changes

- 294445c: Add `convertAtQuotePerBase` for quote-per-base FX snapshots (golden USD × IDR rate path).

## 0.3.1

### Patch Changes

- 78d8154: Add `parseRoundedAmount` and amount-only TanStack Form helpers (`createAmountOnlyFieldValidators`, `submitAmountOnlyFormValue`) for shared-currency ERP/QUPS line fields.

## 0.3.0

### Minor Changes

- c6cf43f: Add adapter subpaths (`./drizzle`, `./rest`, `./zod`, `./express`, `./nest`, `./client`, `./react`). Move implementation under `src/core/`; root export unchanged. Zod 4 only (`peer: zod ^4`). Per-subpath docs.

## 0.2.1

### Patch Changes

- 7847ca5: Add MIT license: root `LICENSE`, per-package `LICENSE` in publish tarball, and `"license": "MIT"` in `package.json`.

## 0.2.0

### Minor Changes

- 6f7bfa7: Add advanced money arithmetic: `Money.sum`/`min`/`max`/`average`, percent helpers, dimensionless ratios, and `Percent`/`Discount`/`Markup`/`Tax` operators.

## 0.1.0

### Minor Changes

- 713ceb8: Initial public release of `@eristack/money` and `@eristack/jwt-auth`.
