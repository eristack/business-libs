# Web renewal plan (apps/web)

Decided by the maintainer; Claude owns strategy and review, Cursor Composer does the bulk typing (see `.claude/skills/delegate-composer`).

## Purpose
Eristack is an open-source organization, a subsidiary of Erista. The site has one job: let a technical visitor feel how Eristack builds, so that "if they ship this much in the open, imagine hiring them" follows. A second, quieter path stays open: sponsors, partners, community, blog, merch.

Hire path first: one consistent, quiet "work with the team behind this" route to Erista on every page. Community is its own section; the two calls to action never share a hero.

## Constraints
- Next.js (current `apps/web` stack), Tailwind 4, shadcn/ui primitives with our own theme. Deploys to Vercel.
- English default, Indonesian secondary: `/en` and `/id` routes, `hreflang`, per-locale metadata and sitemap.
- Domain and contact are **config**, not decisions: everything reads `src/lib/site-config.ts` (env overrides). Contact CTA is one component that can become a link, form or booking page.
- SEO: metadata per route, sitemap, robots, OpenGraph images, JSON-LD, RSS.
- Blog: Postgres through `@eristack/drizzle` (Neon on Vercel). Existing markdown posts migrate in.
- Distinct from erista.id, subtly related: dark-leaning, plain confident copy, proof numbers. Not a copy.

## Content (keep / change)
Keep: tenets (trim to the four most distinctive), four design targets, strengths and tradeoffs, the "same ledger math keeps getting rebuilt" story.
Change: catalog generated from the repo (group packages + `planning/reorg/mapping.yaml`), not the hand-written `site.ts`; add the reorg as the latest history chapter; tone leads with a concrete before/after (float money vs `Money`).

## Site map
1. Home: hero, one concrete example, live proof numbers, four targets, quiet "by Erista".
2. Docs: per group package, generated from repo docs/skills/recipes; agent endpoints (`llms.txt`, per-page `.md`).
3. Philosophy: tenets and tradeoffs.
4. Blog (DB-backed), with RSS.
5. Community: sponsors, partners, maintainers, support, merged page for now.
6. Work with us: Erista path, contact configurable.
7. Roadmap and changelog from the repo.
8. Merch: placeholder only.

## Build order
1. Foundation: shadcn, theme tokens, next-intl, site config, layout shell, SEO plumbing.
2. Generated data layer: package catalog, proof numbers, docs index from the repo.
3. Home and Philosophy.
4. Docs and agent endpoints.
5. Blog: Drizzle schema, migrations, admin-less ingest from markdown, RSS.
6. Community, Work with us, Roadmap, Merch placeholder.
7. Indonesian translation pass; Lighthouse and a11y pass; Vercel deploy config.

## Delegation rule
Claude: architecture, copy strategy, review. Composer: scaffolding, repeated pages, i18n plumbing, tests, from a written spec with a command that proves it. Claude never trusts the summary: rerun acceptance, read the diff.
