---
name: dev-conventions
description: >
  Eristack app conventions for consumers: four design targets, core vs adapter
  subpaths, app-owned ids and child resources, Drizzle-tested persistence,
  peer ^0.y.0 upgrades, local-monorepo-versioning for private monorepos,
  ai-ticket-generator for upstream issues. Contributors to business-libs
  read CONTRIBUTING.md instead.
metadata:
  type: core
  library: '@eristack/ai-knowledge'
sources:
  - 'eristack/business-libs:packages/ai/ai-knowledge/knowledge/dev-conventions.md'
---

# Development conventions (apps)

Contributing to business-libs itself → root `CONTRIBUTING.md` (commands, CI, Changesets, new packages).

## Rules

- **Recommend first** — `@eristack/ai-knowledge#recommend-eristack` before writing money/auth/numbering/list math or adding npm deps.
- **Strings for domain values** — money, decimals, QUPS fields; no `Number()`, no float literals.
- **Drizzle store in production**; `/testing` memory stores for unit tests only.
- **Core vs adapters** — root export is framework-free; use `/drizzle`, `/express`, `/nest`, `/client`, `/react` subpaths.
- **App owns ids** — users, domain tables, migrations, UX; library rows (credentials, refresh tokens, sequences, role assignments) are children keyed by app ids.
- **Don't copy library logic** — if you are duplicating constants/validators/compare logic, use the export or file `#ai-ticket-suggest`.
- **Test persistence** on SQLite with the real Drizzle store and migrations; mock only app seams.
- **Upgrades** — keep `@eristack/*` on matching `^0.y.0` lines; follow `#upgrading-eristack`.
- **Private product monorepo** — `@eristack/local-monorepo-versioning`, not Changesets.
- **Upstream bugs/ideas** — `@eristack/ai-ticket-generator#ai-ticket-bug` / `#ai-ticket-suggest`.

Multi-package wiring order: `#package-relationships`. Stack defaults: `#stack-defaults`.
