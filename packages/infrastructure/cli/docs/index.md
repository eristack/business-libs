---
title: Overview
description: Generate an Eristack ERP with eristack questions, plan, and init. What each command does, and which answers this version can build.
---

# @eristack/cli

`@eristack/cli` (bin `eristack`) turns a JSON answers file into a pnpm monorepo: `apps/api`, `packages/contracts`, `packages/domain`, `packages/db`, plus committed `eristack.json`. Standards are applied without asking. Questions exist only for real trade-offs.

This package version ships these commands:

| Command | Does |
| --- | --- |
| `eristack questions --kind erp [--json]` | Print the decision schema (id, question, options, default, requires, conflicts, triggers) plus follow-ups |
| `eristack plan --answers <file> [--preset <id>] [--yes] [--json]` | Resolve layers, packages, standards, and the file list. Writes nothing |
| `eristack init [dir] [--answers <file>] [--preset <id>] [--yes] [--json] [--dry-run] [--no-install] [--no-git] [--link-workspace <repoRoot>]` | Write the tree. Same answers, same bytes. On a TTY, omit `--answers` to answer the questions interactively |
| `eristack explain <id> [--json]` | Print a standard, decision, option, layer, or error code: rule, why, packages, skills |
| `eristack add <capability> [--cwd dir] [--answers file] [--dry-run] [--json] [--no-install]` | Overlay an offered capability onto an existing generated app |
| `eristack doctor [--cwd dir] [--json] [--fix-hints]` | Static checks on a generated app. Exit code 1 on errors. Never writes files |

`--json` stdout is JSON only. Errors use `{ "error": { "code", "message", "reason" } }` with codes `ANSWERS_INVALID`, `CONSTRAINT_VIOLATED`, `DIR_NOT_EMPTY`, `EXPLAIN_UNKNOWN`, `ADD_NOT_ADDITIVE`, and `ADD_CONFLICT`.

## What this version offers

| Answer | Offered values |
| --- | --- |
| `archetype` | `document-erp`, `service-job`, `custom` |
| `http` | `express`, `nest` |
| `orm` | `drizzle`, `prisma` |
| `sibling` | `none`, `other` |
| `tenancy` | `single`, `schema-per-tenant` |
| `gateway` | `none`, `vercel` |
| `frontend` | `api-only`, `react` |
| `buildOrder` | `backend-first`, `backseat-first` |
| `modules` | `documents`, `accounting`, `inventory`, `payments`, `messaging`, `files` |
| `signIn` | `oauth-client` (Google), `magic-link`, `api-keys` |
| `authorization` | `rbac`, `rbac-abac` |
| `deploy` | `vercel`, `node` |
| `costing` | with `inventory`: `fifo`, `lifo`, `fefo`, `hifo`, `lofo`, `movingAverage`, `weightedAverage`, `standardCost` |
| `qa` | with `react`: `none`, `playwright` |

Not every combination can be built. [Getting started](./getting-started.md) lists the rules, and `plan` returns the reason as `CONSTRAINT_VIOLATED`. Every accepted pair of choices is generated, type-checked and booted in the [matrix](./matrix.md).

`--yes` fills missing answers with the defaults of `decisions.yaml`: Express, Drizzle, one tenant, API-only, documents, RBAC, Vercel.

Production persistence uses the `pgsql` dialect. SQLite is the local and test default when `APP_DB_DIALECT` and `DATABASE_URL` are unset.

## Next

- [Getting started](./getting-started.md) — questions → plan → init → boot
- [Blueprint](./blueprint.md) — `eristack.json`, layer order, ownership hashes
- [Standards](./standards.md) — mandatory ERP rules from `erp-standards.yaml`
- [Matrix](./matrix.md) — CI cells and how to run them locally
- [Add](./add.md) — overlay tenancy, modules, and other offered capabilities
- [Doctor](./doctor.md) — static checks, findings, and fixtures
- [Explain](./explain.md) — standards, decisions, layers, and error codes
