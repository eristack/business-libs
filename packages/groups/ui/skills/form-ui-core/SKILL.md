---
name: form-ui-core
description: >
  @eristack/ui/form-ui string-first native inputs: MoneyInput { amount, currency, onAmountChange,
  onParsed, round } (blur → submitAmountOnlyFormValue: HALF_EVEN to currency scale, "12.345"→"12.34",
  no padding, round:false keeps scale, invalid throws ParseError), PercentInput
  { value, onValueChange }, TimestampWallInput { value YYYY-MM-DD, onValueChange }, SearchableSelect
  { value, options, onValueChange, loading }, FormField { label, hint, error }. Use for document
  header fields, master pickers, line-grid cells, filter editors with
  TanStack Form; values equal API strings (MoneyJSON/decimal/wall). No number inputs, no styles.
metadata:
  author: eristack
  version: "0.1"
  type: core
  library: "@eristack/ui/form-ui"
sources:
  - packages/ui/form-ui/docs/getting-started.md
---

# @eristack/ui/form-ui

Strings in, strings out; money normalises on blur.

```tsx
function LinePricingFields() {
  const money = createAmountOnlyFieldValidators({ currency, required: true });

  return (
  <>
    <form.Field name="unitPrice" validators={money}>
      {(f) => (
        <FormField label="Unit price" error={f.state.meta.errors[0]}>
          <MoneyInput
            amount={f.state.value}
            currency={currency}
            onAmountChange={f.handleChange}
            onBlur={f.handleBlur}
          />
        </FormField>
      )}
    </form.Field>
    <PercentInput value={rate} onValueChange={setRate} />
    <TimestampWallInput value={due} onValueChange={setDue} />
    <SearchableSelect
      value={partnerId}
      onValueChange={setPartnerId}
      options={partnerOptions}
      loading={loading}
      aria-label="Partner"
    />
  </>
  );
}
```

## Checklist

1. Form state holds decimal strings / `YYYY-MM-DD`; never `Number()`.
2. `MoneyInput` blur: `""` untouched; extra decimals rounded HALF_EVEN (or kept with `round: false`); `"1,250"`/`"abc"` throw — attach money validators so errors show before blur. Locale drafts: `sanitizeNonNegativeDecimalDraft` while typing, `normalizeDecimalSeparators` (`"1.234,5"` and `"1234.5"` → `"1234.5"`), `formatDecimalDisplay` (id-ID / en-US, digit-safe), `normalizeCurrencyAmountInput` (Money parse + non-negative clamp).
3. Currency change → re-normalise amounts with `Money.of(amount, newCurrency).amountString()`.
4. Percent/date inputs don't normalise; validate on submit (`@eristack/primitives/percent`, `@eristack/primitives/timestamp/zod`).
5. Style via `className` passthrough / `.erista-form-field*`; or use headless `useMoneyField` with shadcn `Input` for custom markup.

## Do not

- Swap to `type="number"`.
- Put thousands separators into `amount` without stripping before blur.
- Treat the wall date as an instant.


