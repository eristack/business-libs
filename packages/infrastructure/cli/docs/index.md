---
title: Overview
description: Generate an Eristack ERP with eristack questions, plan, and init. This CLI version offers Express or Nest, Drizzle, API-only, and the documents module.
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

`plan` and `init` succeed only for this combination:

| Answer | Offered value |
| --- | --- |
| `http` | `express` or `nest` |
| `orm` | `drizzle` |
| `sibling` | `none` |
| `tenancy` | `single` |
| `gateway` | `none` |
| `frontend` | `api-only` |
| `buildOrder` | `backend-first` |
| `modules` | `[documents]` |
| `signIn` | `[]`, `oauth-client`, `magic-link`, `api-keys` |
| `authorization` | `rbac` or `rbac-abac` |
| `deploy` | `vercel` or `node` |
| `archetype` | `document-erp`, `service-job`, or `custom` (modules must stay `[documents]`) |

Any other combination returns `CONSTRAINT_VIOLATED` with reason `not offered in this CLI version`. `questions --json` still prints the full decision schema, including options this version rejects.

`--yes` fills missing keys from `decisions.yaml` defaults. Several of those defaults (`frontend=react`, and others) are outside the offered set, so a partial answers file plus `--yes` fails until every offered value is set. Pass a complete answers file, or `--preset minimal-api-express-drizzle`.

Generated apps are API-only: `apps/web` is omitted. Production persistence is Drizzle with dialect `pgsql`. SQLite is the local and test default when `APP_DB_DIALECT` and `DATABASE_URL` are unset.

## Next

- [Getting started](./getting-started.md) — questions → plan → init → boot
- [Blueprint](./blueprint.md) — `eristack.json`, layer order, ownership hashes
- [Standards](./standards.md) — mandatory ERP rules from `erp-standards.yaml`
- [Matrix](./matrix.md) — CI cells and how to run them locally
- [Add](./add.md) — overlay tenancy, modules, and other offered capabilities
- [Doctor](./doctor.md) — static checks, findings, and fixtures
- [Explain](./explain.md) — standards, decisions, layers, and error codes
