# @eristack/pbac

## 0.2.5

### Patch Changes

- 598c6f6: Last release before the group-package migration. README now points to `@eristack/access/pbac`.

## 0.2.4

### Patch Changes

- 301e021: Deprecate the /backseat subpath(s); they move with the group migration.

## 0.2.3

### Patch Changes

- b793eed: Add transition table validator, policy registry OpenAPI export, and testing subpath.

## 0.2.2

### Patch Changes

- 294445c: Add `documents.transitions()` declarative status transition helper.

## 0.2.1

### Patch Changes

- 7847ca5: Add MIT license: root `LICENSE`, per-package `LICENSE` in publish tarball, and `"license": "MIT"` in `package.json`.

## 0.2.0

### Minor Changes

- 8015590: Add `./backseat` and `./backseat/store` adapters across spine packages for browser prototypes (IndexedDB persistence + registerRoute/registerAction wiring). Adds `@eristack/backseat/adapters` REST bridge utilities.

## 0.1.0

### Minor Changes

- 5cdaca4: Add access-control services: `@eristack/rbac` (boolean roles/permissions), `@eristack/abac` (attribute policy functions), and `@eristack/pbac` (document software policies), each with core + Express/Nest/React adapters (RBAC also Drizzle).
