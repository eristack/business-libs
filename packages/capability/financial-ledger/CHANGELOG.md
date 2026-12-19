# @eristack/financial-ledger

## 0.2.8

### Patch Changes

- 598c6f6: Last release before the group-package migration. README now points to `@eristack/business/financial-ledger`.

## 0.2.7

### Patch Changes

- 6c01885: Deprecate the /backseat subpath(s); they move with the group migration.

## 0.2.6

### Patch Changes

- d2a6f24: Add optional idempotencyKey on financial post input.

## 0.2.5

### Patch Changes

- 66b0029: Add `displayBalance` and `signedBalances` for credit-normal chart UI signs after `trialBalance`.

## 0.2.4

### Patch Changes

- b793eed: Add trialBalance, balanced posting pair and reversal helpers, and testing subpath re-export.

## 0.2.3

### Patch Changes

- Move `@eristack/money` and `@eristack/hash-chained-ledger` to peerDependencies.

## 0.2.2

### Patch Changes

- Updated dependencies [294445c]
  - @eristack/money@0.3.2
  - @eristack/hash-chained-ledger@0.1.1

## 0.2.1

### Patch Changes

- Updated dependencies [78d8154]
  - @eristack/money@0.3.1

## 0.2.0

### Minor Changes

- c6cf43f: Add `hydrateLedgerEntry`, `hydrateLedgerSnapshot`, and `moneyFromLedgerAmount` for read paths. Hashed ledger SQL unchanged.

### Patch Changes

- Updated dependencies [c6cf43f]
  - @eristack/money@0.3.0

## 0.1.1

### Patch Changes

- 7847ca5: Add MIT license: root `LICENSE`, per-package `LICENSE` in publish tarball, and `"license": "MIT"` in `package.json`.
- Updated dependencies [7847ca5]
  - @eristack/money@0.2.1
  - @eristack/hash-chained-ledger@0.1.1

## 0.1.0

### Minor Changes

- 8015590: Add `./backseat` and `./backseat/store` adapters across spine packages for browser prototypes (IndexedDB persistence + registerRoute/registerAction wiring). Adds `@eristack/backseat/adapters` REST bridge utilities.

### Patch Changes

- Updated dependencies [8015590]
  - @eristack/hash-chained-ledger@0.1.0

## 0.0.1

### Patch Changes

- eca41d2: Add hash-chained ledger service and stock / financial / valuation capability packages.
- Updated dependencies [eca41d2]
  - @eristack/hash-chained-ledger@0.0.1
