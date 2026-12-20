# @eristack/web

Public marketing site for [Eristack](https://eristack.dev): open TypeScript business libraries, generated docs, blog, and agent entry points (`llms.txt`, raw markdown). English and Indonesian (`/en`, `/id`). Built by [Erista](https://erista.id).

## Local development

From the monorepo root:

```bash
pnpm web
```

From this directory:

```bash
pnpm install   # run from repo root with full permissions
pnpm dev       # http://127.0.0.1:3000 (webpack; see package.json for turbo/clean variants)
```

## Environment variables

Copy `.env.example` to `.env.local` and adjust:

| Variable | Purpose |
| -------- | ------- |
| `NEXT_PUBLIC_SITE_URL` | Canonical base URL for metadata, sitemap, RSS |
| `NEXT_PUBLIC_CONTACT_KIND` | `link`, `mailto`, or `form` for the contact CTA |
| `NEXT_PUBLIC_CONTACT_HREF` | Target URL or `mailto:` for the CTA |
| `DATABASE_URL` | Optional Neon Postgres for blog when not using markdown-only |
| `ADMIN_PASSWORD` | Shared password for `/admin` (with `ADMIN_SESSION_SECRET`) |
| `ADMIN_SESSION_SECRET` | HMAC secret for admin session cookie (≥ 32 characters) |

Constants also live in `src/lib/site-config.ts` with the same env keys.

## Generated data

- **Site catalog & stats:** from the repo root, `pnpm sync` writes `src/generated/site-data.json` (packages, doc index, proof numbers, backlog). The web app imports that file; run sync after adding packages or changing docs `_meta.json`.
- **Library docs:** rendered from `packages/<category>/<name>/docs/` (not copied into this app). URLs: `/docs/<slug>/<page>`.
- **Blog:** markdown in `content/blog/*.md`. Optional DB: set `DATABASE_URL`, run `pnpm db:generate` (Drizzle migrations in this app), then `pnpm blog:ingest` to load posts.

## Vercel

- **Root Directory:** `apps/web`
- Enable **Include source files outside of the Root Directory** (docs and sync trace into `packages/`).
- **Node.js:** 22
- **Build command:** `pnpm build` (run from `apps/web`; monorepo install at root)
- Env: set the variables from `.env.example`; add `DATABASE_URL` for production blog if needed.

## Admin

Private English-only area at `/admin` (not in the sitemap; `robots: noindex`). Set `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET` (at least 32 characters) in Vercel and `.env.local`. Without both, admin shows a disabled notice.

With `DATABASE_URL`, run migrations in `drizzle/` (`0001_page_views.sql`, `0002_blog_revisions.sql` for editor history) against Neon, then use **Dashboard** for site traffic, **Blog analytics** for post metrics, and **Posts** for the markdown editor (toolbar, preview, autosave, revisions). Without `DATABASE_URL`, the site keeps working: analytics collection is a no-op (still `204`), admin shows a connect-database notice, and the public blog stays markdown-only.

**Privacy:** the collect beacon does not store IP or full user-agent. Visitors are counted with a daily-rotating `visitor_hash` (SHA-256 of salt + IP + UA). `navigator.doNotTrack === "1"` skips collection; bots are dropped. Beacon is off in `development`.

## Checklists

**New package on the site**

1. Add or update the package in the monorepo and its `docs/` + `_meta.json`.
2. From repo root: `pnpm sync`.
3. Confirm the package appears under `/docs` and in `llms.txt`.

**New blog post**

1. Add `content/blog/<slug>.md` with frontmatter (`title`, `description`, `date`, `author`).
2. For DB-backed deploy: `pnpm blog:ingest` with `DATABASE_URL` set.
3. Post appears at `/[locale]/blog/<slug>` and in `/feed.xml`.

## Scripts

| Script | Purpose |
| ------ | ------- |
| `pnpm dev` | Dev server (webpack) |
| `pnpm build` | Production build |
| `pnpm typecheck` | `next typegen` + `tsc` |
| `pnpm lint` | ESLint |
| `pnpm test` | Contrast, i18n parity, site-data, blog, doc-link checks |
| `pnpm db:generate` | Drizzle migration files |
| `pnpm blog:ingest` | Import markdown blog into Postgres |

## Local Postgres

```bash
createdb eristack_web
printf 'DATABASE_URL=postgres://localhost:5432/eristack_web\nADMIN_PASSWORD=change-me\nADMIN_SESSION_SECRET=%s\n' "$(openssl rand -hex 24)" > .env.local
pnpm db:migrate     # applies drizzle/*.sql, tracked in __web_migrations, safe to re-run
pnpm dev            # /admin now stores analytics and posts locally
```

URLs whose host is `localhost`/`127.0.0.1` use node-postgres; any other host uses the Neon HTTP driver. Both the public blog and the admin use the same switch (`src/lib/db/connect.ts`).
