---
"@eristack/ui": patch
---

form-ui: add locale-aware decimal draft helpers (`normalizeDecimalSeparators`, `normalizeCurrencyAmountInput`, `formatDecimalDisplay`, `sanitizeNonNegativeDecimalDraft`). They work on decimal strings only, so large values keep every digit.
