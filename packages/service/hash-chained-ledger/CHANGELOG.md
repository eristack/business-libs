# @eristack/hash-chained-ledger

## 0.1.7

### Patch Changes

- 598c6f6: Last release before the group-package migration. README now points to `@eristack/business/hash-chained-ledger`.

## 0.1.6

### Patch Changes

- 301e021: Deprecate the /backseat subpath(s); they move with the group migration.

## 0.1.5

### Patch Changes

- a311d81: Add UNIQUE (chain_id, sequence) on Drizzle entry tables and retry append on sequence contention. Existing apps must add `{prefix}_entries_chain_seq_uq` in a migration.

## 0.1.4

### Patch Changes

- d2a6f24: Add optional idempotencyKey on append with Drizzle unique index for retry-safe ledger entries.

## 0.1.3

### Patch Changes

- b793eed: Add exportChainAuditJson, richer verify warnings, hash parity test, and testing sqlite helpers.

## 0.1.2

### Patch Changes

- Add `./testing` export with sqlite HCL harness (`setupHclSqlite`, tamper helpers). Deprecate memory store on main entry.

## 0.1.1

### Patch Changes

- 7847ca5: Add MIT license: root `LICENSE`, per-package `LICENSE` in publish tarball, and `"license": "MIT"` in `package.json`.

## 0.1.0

### Minor Changes

- 8015590: Add `./backseat` and `./backseat/store` adapters across spine packages for browser prototypes (IndexedDB persistence + registerRoute/registerAction wiring). Adds `@eristack/backseat/adapters` REST bridge utilities.

## 0.0.1

### Patch Changes

- eca41d2: Add hash-chained ledger service and stock / financial / valuation capability packages.
