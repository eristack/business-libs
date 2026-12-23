---
title: Getting started
description: Run eristack questions, plan, init, add, doctor, and explain, then boot the generated API. Lists the answers this CLI version offers and the flags that match src/cli.ts.
---

# Getting started

Build the CLI in this repo, then run the bin. On a TTY, `eristack init` with no `--answers` asks the decision questions. Non-TTY `init` and every `plan` still need `--answers` or `--preset` (or `--yes` to fill schema defaults).

```bash
pnpm --filter @eristack/cli build
node packages/infrastructure/cli/dist/cli.js --help
```

`--help` prints:

```text
Usage:
  eristack questions --kind erp [--json]
  eristack plan --answers <file> [--preset <id>] [--yes] [--json]
  eristack init [dir] [--answers <file>] [--preset <id>] [--yes] [--json] [--dry-run] [--no-install] [--no-git] [--link-workspace <repoRoot>]
  eristack add <capability> [--cwd dir] [--answers file] [--dry-run] [--json] [--no-install] [--link-workspace <repoRoot>]
  eristack explain <id> [--json]
  eristack doctor [--cwd dir] [--json] [--fix-hints]
```

Parsed flags that usage does not list: `--cwd <dir>` (resolve `--answers`, `[dir]`, and `--link-workspace` against this directory), `--kind` (only `erp`), `--help`.

## Phase 1 answers

This CLI version offers the options marked `offered: true` in `standards/decisions.yaml`. `questions --json` includes `offered` on every option. The list below must match that YAML set:

- `archetype=document-erp`
- `archetype=service-job`
- `archetype=custom`
- `http=express`
- `http=nest`
- `orm=drizzle`
- `orm=prisma`
- `sibling=none`
- `sibling=other`
- `tenancy=single`
- `tenancy=schema-per-tenant`
- `gateway=none`
- `gateway=vercel`
- `frontend=api-only`
- `frontend=react`
- `buildOrder=backend-first`
- `modules=accounting`
- `buildOrder=backseat-first`
- `modules=documents`
- `modules=files`
- `modules=inventory`
- `modules=payments`
- `modules=messaging`
- `signIn=api-keys`
- `signIn=magic-link`
- `signIn=oauth-client`
- `oauthProviders=google`
- `authorization=rbac`
- `authorization=rbac-abac`
- `deploy=node`
- `deploy=vercel`
- `project=prompt`
- `costing=fefo`
- `costing=fifo`
- `costing=hifo`
- `costing=lifo`
- `costing=lofo`
- `costing=movingAverage`
- `costing=standardCost`
- `costing=weightedAverage`
- `qa=none`
- `qa=playwright`

`project.name` is required unless `init [dir]` supplies a fallback from the directory name.

## What does not go together

Three things are listed but not offered yet: `archetype=inventory-accounting`, `signIn=oauth-provider`, and OAuth providers other than `google`. `questions --json` still shows them so an agent can see the full menu. `plan` and `init` reject them with "not offered in this CLI version".

Every app includes `documents`. Some other choices need each other:

| Choice | Needs |
| --- | --- |
| `accounting`, `inventory`, `payments`, `messaging`, `files` | `http=express`, `orm=drizzle`, `sibling=none` and `tenancy=single` |
| `tenancy=schema-per-tenant` | `orm=drizzle` |
| `gateway=vercel` | `tenancy=schema-per-tenant` and `deploy=vercel` |
| `buildOrder=backseat-first`, `qa=playwright` | `frontend=react` |

`plan` and `init` return the reason:

```json
{
  "error": {
    "code": "CONSTRAINT_VIOLATED",
    "message": "Payments are offered on single-tenant apps in this CLI version.",
    "reason": "Payments are offered on single-tenant apps in this CLI version."
  }
}
```

`--preset <id>` uses a ready set of answers: `minimal-api-express-drizzle`, `full-document-erp-tenancy`, `all-modules-single-tenant` or `nest-prisma-sibling`.

## Agent loop

```bash
# 1. Read the menu
node packages/infrastructure/cli/dist/cli.js questions --kind erp --json > menu.json

# 2. Show the resolved tree before writing
node packages/infrastructure/cli/dist/cli.js plan --answers answers.json --json

# 3. Create the app
node packages/infrastructure/cli/dist/cli.js init my-erp --answers answers.json --yes --json

# 4. Check the generated app, fix findings, load the named skill
node packages/infrastructure/cli/dist/cli.js doctor --cwd my-erp --json

# 5. Later, add an offered capability without starting over
node packages/infrastructure/cli/dist/cli.js add tenancy --cwd my-erp --json
```

`questions` prints JSON with or without `--json`. `plan --json` prints `files`, `kind`, `layers`, `omitted`, `packages`, `standards`, and `warnings`. `init --json` prints `dir`, `files`, `layers`, and `warnings`.

`--yes` accepts `decisions.yaml` defaults for unanswered keys. The frontend default is `api-only`. Write every offered answer in the file, or use the preset:

```bash
node packages/infrastructure/cli/dist/cli.js plan --preset minimal-api-express-drizzle --yes --json
node packages/infrastructure/cli/dist/cli.js init my-erp --preset minimal-api-express-drizzle --yes --json --no-git
```

`--dry-run` resolves and prints the same payload as `init` without writing. `--no-install` skips `pnpm install`. `--no-git` skips `git init`. `--cwd` sets the working directory for relative paths.

## Interactive init

When stdin and stdout are TTYs, `eristack init [dir]` with no `--answers` and no `--preset` asks each `questions --json` decision in order. The prompt lists only `offered: true` options. Empty input keeps the default. Follow-ups (`costing`, `oauthProviders`) appear only when their parent answer triggers them. Gateway is asked only when tenancy is `schema-per-tenant`. A rejected choice prints the resolver `CONSTRAINT_VIOLATED` reason and asks again. `--yes` skips the prompts and fills schema defaults.

Humans can also run `pnpm create eristack my-erp`, which delegates to `eristack init`.

`init` into a non-empty directory returns `DIR_NOT_EMPTY`. Non-TTY `init` without `--answers` and `--preset` returns `ANSWERS_INVALID`.

From this unpublished workspace, link packages instead of the registry:

```bash
node packages/infrastructure/cli/dist/cli.js init /tmp/erp-skel \
  --preset minimal-api-express-drizzle --yes --json --no-git \
  --link-workspace "$PWD"
```

## Answers file

Save this as `answers.json` for a Node-hosted API:

```json
{
  "archetype": "custom",
  "http": "express",
  "orm": "drizzle",
  "sibling": "none",
  "tenancy": "single",
  "gateway": "none",
  "frontend": "api-only",
  "buildOrder": "backend-first",
  "modules": ["documents"],
  "signIn": [],
  "authorization": "rbac",
  "deploy": "node",
  "project": {
    "name": "minimal-api",
    "scope": null,
    "extraLocales": [],
    "gitInit": true,
    "install": true
  }
}
```

Use `"http": "nest"` for the Nest layer (`apps/api/src/app.module.ts`, `registerAsync` modules). Use `"deploy": "vercel"` for the Vercel layer (`apps/api/api/index.ts`, `vercel.json`). Use `"frontend": "react"` to generate `apps/web` (Vite + React, TanStack Router). Use `"qa": "playwright"` with React to add the `@eristack/qa` Playwright preset. Use `"buildOrder": "backseat-first"` with React so `apps/web` starts on `@eristack/backseat`; set `VITE_DATA_SOURCE=api` to use the real API with the same fetch client and routes. API-only remains the default. The QA default is `none`.

## Boot the generated app

```bash
cd my-erp
cp .env.example .env
```

Set `JWT_ACCESS_SECRET` in `.env` (no fallback). Leave `APP_DB_DIALECT` empty for SQLite, or set `APP_DB_DIALECT=pgsql` and `DATABASE_URL` for Postgres. Dialect string is `pgsql`.

```bash
pnpm install
pnpm schema:check
pnpm typecheck
pnpm test
pnpm --filter @minimal-api/api start
```

The API listens on `PORT` (default `3001`). Drizzle apps run migrations in `openDrizzle` on boot. Prisma apps run `prisma migrate deploy` from `packages/db` (`pnpm db:migrate`); never `prisma migrate reset` or `db push --accept-data-loss`.

```bash
curl -s http://127.0.0.1:3001/health

curl -s -X POST http://127.0.0.1:3001/auth/register \
  -H 'content-type: application/json' \
  -d '{"username":"smoke","password":"smoke-password","displayName":"Smoke"}'

curl -s -X POST http://127.0.0.1:3001/auth/login \
  -H 'content-type: application/json' \
  -d '{"username":"smoke","password":"smoke-password"}'
```

`POST /documents` needs `Authorization: Bearer <accessToken>` and an `Idempotency-Key`. Amounts are decimal strings. Lines may use more than one currency. The response includes a document `number` and `version`.

Money and QUPS fields stay strings. App-supplied ids are `text`. Library-generated ids are UUID v7. See [Standards](./standards.md).

## React web app

With `frontend=react`, boot the API, then:

```bash
pnpm --filter @minimal-api/web build
API_PROXY_TARGET=http://127.0.0.1:3001 pnpm --filter @minimal-api/web preview
```

On a multi-tenant app the API reads the tenant from the host. Set `TENANCY_BASE_DOMAIN=localhost` while developing, create a tenant with `POST /admin/tenants`, and open the web app on its host: `http://acme.localhost:4173`. Browsers send `*.localhost` to your machine.

Backseat-first apps default `VITE_DATA_SOURCE=backseat`. The same screens call `/auth` and `/documents`; flip `VITE_DATA_SOURCE=api` and rebuild to talk to the real API.

QA is a follow-up on React (`qa=playwright`, or `eristack add qa`). It uses `@eristack/qa/playwright`. Install Chromium once per machine or CI image:

```bash
pnpm --filter @minimal-api/web exec playwright install --with-deps chromium
QA_USER=smoke QA_PASSWORD=smoke-password pnpm --filter @minimal-api/web qa
```

- `QA_BASE_URL` — deployed app. Unset or empty uses the local preview/dev URL.
- `QA_USER` / `QA_PASSWORD` — `loginSetup`. Unset `QA_USER` skips the setup project.

Do not commit `apps/web/qa/.auth/`. API-only answers reject `qa=playwright` with `CONSTRAINT_VIOLATED`.

## Flags

| Flag | Commands | Meaning |
| --- | --- | --- |
| `--json` | all | JSON on stdout; errors as the envelope |
| `--yes` | `plan`, `init` | Fill missing answers from schema defaults |
| `--preset <id>` | `plan`, `init` | Answers from a `decisions.yaml` example id |
| `--dry-run` | `init`, `add` | Resolve without writing |
| `--no-install` | `init`, `add` | Skip `pnpm install` |
| `--no-git` | `init` | Skip `git init` |
| `--cwd <dir>` | all | Working directory for relative paths |
| `--link-workspace <repoRoot>` | `init`, `add` | Rewrite `@eristack/*` deps to `link:` paths (CI / local) |
| `--answers <file>` | `plan`, `init`, `add` | Answers JSON path (`add` uses it for follow-ups) |
| `--kind erp` | `questions` | Decision schema kind |
| `--help` | all | Print usage on stderr |
| `--fix-hints` | `doctor` | Include a `hint` on each finding |
