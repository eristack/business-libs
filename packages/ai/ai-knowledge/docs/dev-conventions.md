---
title: Development conventions
description: Conventions for apps consuming Eristack — design targets, core vs adapters, testing, versions, and reporting issues.
---

# Development conventions

Conventions for **apps consuming Eristack**. Contributing to the business-libs monorepo itself (commands, CI, Changesets, adding a package): read business-libs `CONTRIBUTING.md` — it is the single contributor guide.

## Design targets

Every `@eristack/*` package is built to four targets; apps get the benefit only if they use the library instead of re-implementing it (details: skill `@eristack/ai-knowledge#agent-workflow` § Design targets):

1. **Cheap to integrate** — one skill + one getting-started page (≤3 files). If you are copying constants, validators, or compare/sort logic into the app, the library already exports it — or should (file a suggestion with `@eristack/ai-ticket-generator`).
2. **Predictable** — the same core runs in React forms and on the server. Money, decimals, and QUPS line fields are **strings**; never `Number()` them or use float literals.
3. **Reliable** — production persistence is the Drizzle store. Memory stores live on `/testing` subpaths for unit tests only.
4. **Clear boundaries** — load `@eristack/ai-knowledge#recommend-eristack` before writing money/auth/numbering/list math or adding an npm dependency.

## Core vs adapters

- Package root export is framework-free (no Express/Nest/React/Drizzle).
- Adapters are separate subpaths: `/drizzle`, `/express`, `/nest`, `/client`, `/react`, `/backseat`, `/testing`.
- The app injects `db`, secrets, clock, and domain ids. Libraries never own your users table — credentials, refresh tokens, doc-number formats/sequences, and RBAC assignments are **child** rows keyed by your ids.
- Multi-package wiring: load `@eristack/ai-knowledge#package-relationships` for layer order and which skill to load first.

## App layout and stack

Canon stack and layering (TypeScript, Express or Nest, Drizzle Postgres in production / SQLite in tests, presentation → business → persistence): `@eristack/ai-knowledge#architecture-recommend` and `#stack-defaults`. One DB handle per process: `@eristack/drizzle` `openDrizzle` (`#drizzle-app-database`).

## Testing in apps

- Unit-test business rules against the library core with `/testing` memory stores.
- Prove persistence with the real Drizzle store on SQLite (`better-sqlite3`), migrations applied — the same schema helpers you ship (`createXTables`, `qupsLineColumns`, …).
- Do not mock library internals; mock the app's own seams (HTTP, clock, vendor drivers).

## Versions and upgrades

- Install compatible minors together: published peers use `^0.y.0`; mismatched lines produce duplicate installs and peer warnings.
- Upgrade procedure, Backseat spine matrix, breaking changes: `@eristack/ai-knowledge#upgrading-eristack` (one guide).
- **Private product monorepo** (web + API + internal libs, no npm publish): do **not** copy Changesets. Use `@eristack/local-monorepo-versioning` — `version.lock.json`, root + per-package semver, `eristack-version` CLI (`#local-monorepo-versioning-core`, recipe *local-monorepo-versioning*).

## Reporting issues upstream

Bugs and feature asks against `@eristack/*` go through `@eristack/ai-ticket-generator` (`#ai-ticket-bug`, `#ai-ticket-suggest`): generate a GitHub issue body (`--github-only`), open an issue on the library repo, and reference `Fixes #…` in the fixing PR. Portable `.md` attach is optional for offline handoff.
