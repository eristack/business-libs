---
name: dev-conventions
description: >
  Eristack development conventions: GitHub Flow, Changesets for user-facing
  package changes, core vs adapter boundaries, examples-first wiring, package
  docs as source of truth, HARD RULE docs+ai-knowledge every iteration,
  planning/ backlog + WIP promote-then-delete. Use when contributing to business-libs or
  aligning an app with Eristack norms.
metadata:
  type: core
  library: '@eristack/ai-knowledge'
sources:
  - 'eristack/business-libs:packages/ai/ai-knowledge/knowledge/dev-conventions.md'
---

# Development conventions

Full guide: `knowledge/dev-conventions.md`. Upgrades / Backseat matrix: load `@eristack/ai-knowledge#upgrading-eristack`. Repo Intent index: root `AGENTS.md` (`pnpm agents:map`).

## Package design targets

1. **Cheap (tokens)** — ≤3 files to integrate; export what apps would copy
2. **Predictable** — same core in React + server; string-first; no silent coercion
3. **Reliable** — Drizzle/DB default; tests on real paths; memory stores tests-only
4. **Clear boundaries** — recommend first; consumers must not reinvent domain glue

Full table: `knowledge/agent-workflow.md` § Design targets.

## Quick rules

- **New `@eristack/*` package** — same PR: package docs + skills + recipe + `apps/web` (`site.ts`, `ecosystem-content.ts`) + `pnpm docs:sync` — see § Shipping a new package in the full guide
- **GitHub Flow** — feature branch → PR → `main` only
- **Changesets** required for user-facing package changes; not for docs/CI-only
- **Private deploy monorepos** (consumer apps, no npm) — `@eristack/local-monorepo-versioning` + recipe *local-monorepo-versioning*, not Changesets
- **Debottleneck** — `#package-relationships` before multi-package work; `pnpm debottleneck:check:ci` in PR profile
- **One file per package**, **`patch` on 0.1.x** — `pnpm changesets:check` enforces (no mega changelog, no accidental 1.0.0)
- **Core vs adapters** — no framework imports in core; adapters are separate exports
- **Child resources** — credentials / refresh / formats hang off app-owned entities
- **Docs** — `packages/<category>/<name>/docs` is source of truth; don’t duplicate in the web app
- **HARD RULE** — every package iteration updates docs + Intent skills + recipes (if discoverable) + `pnpm knowledge:sync` / `knowledge:check`
- **Scope** — change only what the task needs

## Planning (monorepo)

1. Pick work from `planning/backlog.yaml`; optional notes in `planning/wip/<id>/` (copy `planning/wip/_template.md`)
2. When shipped: promote to package docs / skills / recipes; sync catalog
3. Delete the WIP folder and the backlog row in the same change
