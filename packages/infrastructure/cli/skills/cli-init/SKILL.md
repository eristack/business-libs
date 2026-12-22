---
name: cli-init
description: >
  Start a new Eristack ERP with @eristack/cli: eristack questions --json, match the user's words to
  answers, eristack plan to preview, eristack init to write the app, then boot it. This version offers
  Express or Nest with Drizzle or Prisma, API-only or React, documents, accounting, inventory, messaging, files, and the Playwright QA preset on React, plus OAuth client, magic link, API keys, and ABAC; anything else returns CONSTRAINT_VIOLATED. Use when asked to
  answers, eristack plan to preview, eristack init to write the app, then boot it. On a TTY, init
  without --answers asks the offered questions. This version offers Express or Nest with Drizzle or
  Prisma, API-only or React, documents, accounting, inventory, messaging, and files, plus OAuth client,
  magic link, API keys, and ABAC; anything else returns CONSTRAINT_VIOLATED. Use when asked to
  scaffold, start or create a new ERP or Eristack app.
metadata:
  author: eristack
  version: "0.1"
  type: core
  library: "@eristack/cli"
sources:
  - packages/infrastructure/cli/docs/getting-started.md
  - packages/infrastructure/cli/docs/blueprint.md
  - packages/infrastructure/cli/docs/standards.md
  - packages/infrastructure/cli/docs/doctor.md
  - packages/infrastructure/cli/docs/explain.md
  - packages/infrastructure/cli/docs/add.md
---

# @eristack/cli: start an ERP

Standards (multi-currency money, UUID v7 ids, doc numbers, optimistic locking, idempotency, the 409 envelope) are applied without asking. Only real trade-offs are questions.

## Loop

```bash
# 1. Read the menu: every decision with options, defaults, conflicts, trigger phrases, and offered
pnpm dlx @eristack/cli questions --kind erp --json

# 2. Write answers.json from what the user said; ask only about what is unspecified

# 3. Preview. Nothing is written. Read CONSTRAINT_VIOLATED reasons and fix the answers
pnpm dlx @eristack/cli plan --answers answers.json --json

# 4. Create the app (empty directory only; otherwise DIR_NOT_EMPTY)
pnpm dlx @eristack/cli init my-erp --answers answers.json --yes --json
# Humans on a TTY: eristack init my-erp   or   pnpm create eristack my-erp

# 5. After init: run doctor, fix what it reports, load the named skill
pnpm dlx @eristack/cli doctor --cwd my-erp --json

# 6. Later: add an offered capability (tenancy, accounting, oauth-client, …)
pnpm dlx @eristack/cli add tenancy --cwd my-erp --json
```

`--json` prints JSON only on stdout; logs go to stderr. Interactive prompts also write to stderr. Agents stay on `--answers` / `--json` and do not drive the TTY prompts. Non-TTY `init` without `--answers` or `--preset` returns `ANSWERS_INVALID`. The same answers always produce the same bytes. The generated `eristack.json` is the single record of the answers, and the generated `AGENTS.md` lists the `intent load` commands for what was installed.

## Phase 1 limits

Each option in `questions --json` has `offered: true|false` from `standards/decisions.yaml`. Offered now: Express or Nest, Drizzle or Prisma, sibling ORM, schema-per-tenant, Vercel gateway, API-only or React, Backseat-first, the documents, accounting, inventory (all eight costing methods), payments, messaging, and files modules, OAuth client, magic link, partner API keys, RBAC or ABAC, deploy `node` or `vercel`, and `qa=playwright` on React. Accounting, inventory, payments, messaging, and files require documents and are Express + Drizzle. API-only is the default. QA defaults to `none`. `qa=playwright` without React returns `CONSTRAINT_VIOLATED` with "QA preset requires a React frontend; API-only has no apps/web." A chosen value whose option is not offered returns `CONSTRAINT_VIOLATED` with "not offered in this CLI version"; tell the user, do not hand-write the missing layer.

## After init

Run `eristack doctor --json` on the generated app. Fix every error finding, then load the `skill` named on that finding (`pnpm exec intent load <skill>`). Re-run doctor until it reports zero errors.

Then install, run `pnpm schema:check`, `pnpm typecheck` and `pnpm test` inside the generated app, boot the API, and check `GET /health`. Money and decimals stay strings. App-supplied ids are `text`; generated primary keys are UUID v7.

`eristack explain <id> --json` prints a standard, decision, layer, or error code. `eristack add <capability>` overlays an offered additive option; foundations return `ADD_NOT_ADDITIVE`. See `docs/add.md`.

Details: `docs/getting-started.md`, `docs/blueprint.md`, `docs/standards.md`, `docs/add.md`, `docs/doctor.md`, `docs/explain.md`.
