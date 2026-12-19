# Roadmap

Direction for `@eristack/*`. Not a calendar. Concrete work lives in [`backlog.yaml`](./backlog.yaml); unpromoted package names live in [`ideas.md`](./ideas.md).

## Principles

1. **Spine first** — money, timestamps, auth, ledgers, and access control before vertical feature packages.
2. **Drizzle-default** — memory stores are for unit tests and browser demos only.
3. **One sharp package** — focused libraries, not a platform. Apps own tables, migrations, and product UX.
4. **Docs + skills + recipes together** — every package change updates `@eristack/ai-knowledge` in the same commit series.
5. **Thin adapters** — Express, Nest, React, Drizzle shells over a framework-free core.

## Layers

Lower layers never import higher ones. Filesystem order under `packages/` matches the numbers.

| # | Layer | Folder | Role |
| ---: | --- | --- | --- |
| 01 | Primitive | `packages/primitive` | Pure value types (money, timestamp, entity-id, address, …) |
| 02 | Registries | `packages/registries` | Authoritative code lists (ISO 3166, UN/LOCODE) — one package per code system |
| 03 | Capability | `packages/capability` | Business capabilities (doc-number, qups, ledgers, tax, valuations) |
| 04 | Service | `packages/service` | Auth, access, lists, integrations, idempotency, outbox |
| 05 | Infrastructure | `packages/infrastructure` | Runtime glue (backseat, logger, rest, vercel-adapters) |
| 06 | UI | `packages/ui` | Headless/presentational React for dense ERP workspaces |
| 07 | Features | `packages/features` | Vertical `@eristack/feature-*` — **reserved, empty** |
| 08 | AI | `packages/ai` | Agent knowledge, tickets, maintainer tooling |

The per-package list with descriptions is the root [`README.md`](../README.md).

## Features layer (07) gate

Empty on purpose. No `@eristack/feature-*` until **all** of these feel boring:

- Ledger family hardened on Drizzle (stock, GL, valuations).
- A full document flow (list → edit → status action) runs on Backseat without inventing HTTP.
- `@eristack/logger` + `@eristack/rest`/`opinion` are the shared HTTP story.
- Party/item/uom/tax gaps resolved, or apps accept app-owned masters.

Until then apps compose the spine: `#document-lines-erp`, `#backseat-then-backend`. Agents must not invent feature packages in consumer repos.

## Not doing

| Idea | Why not |
| --- | --- |
| Vertical ERP modules (procurement, sales, HR, CRM, WMS, POS) | Apps own documents; see Features gate |
| GraphQL gateway | REST + typed clients first |
| Full BPM engine | PBAC + app workflows are enough |
| Multi-tenant SaaS kit | Apps own tenancy |
| Mobile RN kit | Web-first |
| Replacing TanStack Intent | Skills stay the guidance layer |

## Promotion path

`ideas.md` row → `backlog.yaml` item (`kind: package`) → scaffold PR with docs + skill + recipe + site entry → shipped.
