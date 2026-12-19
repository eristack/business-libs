# @eristack/percent

## 0.1.4

### Patch Changes

- 598c6f6: Last release before the group-package migration. README now points to `@eristack/primitives/percent`.

## 0.1.3

### Patch Changes

- 1a0e2d0: Reject non-finite and non-decimal percent strings (`NaN%`, `Infinity`, hex literals) with `PercentParseError`; object-path parsers (`fromBasisPoints`, `PercentInput`) no longer surface raw `DecimalError`.

## 0.1.2

### Patch Changes

- d69c4b5: Add `@eristack/percent/react` headless `usePercentField`.

## 0.1.1

### Patch Changes

- 3781cd5: Initial release: ratio and basis-point parsing, percentOf/plus/minus arithmetic, and Zod schemas. Clear PercentParseError for empty and malformed input.
