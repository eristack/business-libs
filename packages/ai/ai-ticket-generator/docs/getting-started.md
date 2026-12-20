---
title: Getting started
description: ticket.yaml, bug vs suggest skills, and ticket:check
sidebar_position: 2
---

# Getting started

`@eristack/ai-ticket-generator` turns bug reports and ideas into **GitHub issue drafts** (`.eristack/tickets/<id>.github-issue.md` + a `gh issue create` manifest). Optional portable `.md` files remain for email attach. Every publishable `@eristack/*` package must ship **`ticket.yaml`** — CI enforces it via `pnpm exec eristack-ticket check`. See [GitHub issues](./github-issues.md).

---

## Install (consumers)

No runtime dependency required for filing tickets — use Intent skills or CLI:

```bash
pnpm dlx @tanstack/intent@latest load @eristack/ai-ticket-generator#ai-ticket-bug
pnpm dlx @tanstack/intent@latest load @eristack/ai-ticket-generator#ai-ticket-suggest
```

Monorepo maintainers:

```bash
pnpm add -D @eristack/ai-ticket-generator   # optional: library API
pnpm exec eristack-ticket check                 # every publishable package has ticket.yaml
pnpm eristack-ticket --help                  # CLI alias
```

---

## `ticket.yaml` flow (every package)

Each publishable package commits `packages/<category>/<name>/ticket.yaml`:

```yaml
package: "@eristack/access/jwt-auth"
title: jwt-auth
maintainers:
  - support@eristack.dev
scope: >
  JWT access tokens, refresh rotation, credential store child of app users.
outOfScope: >
  OAuth providers, users table, UI login screens.
skills:
  - jwt-auth-core
  - jwt-auth-adapters
```

| Field | Purpose |
| --- | --- |
| `package` | npm name — must match `package.json` |
| `scope` | What maintainers will fix |
| `outOfScope` | Stops agents implementing out-of-band work |
| `skills` | Intent skill ids to load in fixer session |
| `maintainers` | Contact for human escalation |

Bootstrap a new package subscription:

```bash
pnpm eristack-ticket subscribe --package @eristack/new-pkg
# edit scope / skills / maintainers
pnpm exec eristack-ticket check
```

See [Subscription](./subscription.md) for validation rules.

---

## Bug tickets vs suggestion tickets

| | **Bug** (`#ai-ticket-bug`) | **Suggestion** (`#ai-ticket-suggest`) |
| --- | --- | --- |
| Use when | Wrong behavior, regression, crash | Feature idea, API extension |
| Skill | `@eristack/ai-ticket-generator#ai-ticket-bug` | `@eristack/ai-ticket-generator#ai-ticket-suggest` |
| CLI | `pnpm eristack-ticket bug --package … --title …` | `pnpm eristack-ticket suggest …` |
| Evidence | Logs, repro steps required — **do not invent** | Feasibility assessment required |
| Output | `.eristack/tickets/<timestamp>-bug-….md` | `.eristack/tickets/<timestamp>-suggestion-….md` |
| Agent rule | Return file path; human sends to maintainers | Stop if feasibility `unlikely` / `needs-decision` |

### Bug flow (support agent)

1. Load `#ai-ticket-bug` skill
2. Collect: package name, version, logs, steps to reproduce, expected vs actual
3. Run generator → review markdown
4. Redact secrets (tokens, passwords)
5. Send file to maintainer — **humans own git/PR**

### Suggestion flow

1. Load `#ai-ticket-suggest` skill
2. Describe user goal + proposed API
3. Tool runs `assessFeasibility` against target package `ticket.yaml`
4. If `possible` / `partial` → include `implementationSketch`
5. If `unlikely` → explain redirect; do not implement silently

Feasibility table: [Suggestion tickets](./suggestion-tickets.md).

---

## `eristack-ticket check`

```bash
pnpm exec eristack-ticket check
```

Fails when:

- Any publishable `@eristack/*` package lacks `ticket.yaml`
- YAML invalid or `package` field mismatch
- Required keys missing (`scope`, `skills`, …)

Run locally after adding a package. In business-libs, `pnpm check` runs it.

---

## Maintainer fixer-upper loop

Open the generated markdown in a coding agent:

1. Load skills listed in ticket + `ticket.yaml`
2. Reproduce from **Steps to reproduce**
3. Fix in package scope; add tests
4. Update package docs + ai-knowledge if API/behavior changed
5. Human opens PR (agents in this repo do not commit)

Full workflow: [Workflow](./workflow.md).

---

## Library API (optional)

```ts
import { createBugTicket, validateTicket, writeTicketFile } from "@eristack/ai-ticket-generator";

const ticket = createBugTicket({ packageName: "@eristack/business/qups", title: "…", … });
const issues = validateTicket(ticket);
await writeTicketFile(ticket);
```

Prefer Intent skills for interactive collection.

---

## vs other AI packages

| Package | Role |
| --- | --- |
| **ai-ticket-generator** | Cross-org bug/suggestion handoff files |
| **ai-knowledge** | Route features to `@eristack/*` packages |

Decision tree: `@eristack/ai-knowledge#ai-toolbox` → `knowledge/ai-toolbox-decision-tree.md`.

## Private / monorepo-only packages

`eristack-ticket check` validates **publishable** `@eristack/*` packages only. Private app code and `tooling/*` do **not** need `ticket.yaml`. File consumer bugs against the nearest published package via `@eristack/ai-ticket-generator#ai-ticket-bug`.

## Feasibility rubric (suggestions)

| Verdict | When |
| --- | --- |
| **possible** | Fits existing package boundary with ≤3 integration files |
| **partial** | Needs new export or adapter — no new vertical package |
| **unlikely** | Conflicts with design targets (reinventing money, memory-as-prod) |
| **needs-decision** | Horizon / breaking API — maintainer must choose |

Examples: `money` string amounts → **possible**; new FIFO method in valuations → **partial**; `@eristack/feature-invoicing` → **needs-decision** (apps compose spine today).

---

## Next steps

- [Ticket schema](./ticket-schema.md) — YAML + markdown fields
- [Bug tickets](./bug-tickets.md) — required sections
- [Suggestion tickets](./suggestion-tickets.md) — feasibility
- [Recipes](./recipes.md) — when recommend() should load ticket skills


