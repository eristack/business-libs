---
title: Workflow
description: Agent handoff, ticket:check, and the fixer-upper loop
sidebar_position: 6
---

# Workflow

How tickets move from reporter → file → maintainer → agent fix.

## End-to-end

```text
1. Reporter hits a bug / has an idea
2. Agent or human runs Intent skill / CLI / library
3. Facts collected → validateTicket → writeTicketFile (GitHub issue body + manifest)
4. Reporter runs `gh issue create` on eristack/business-libs (or maintainer does)
5. Maintainer triages in GitHub; agent loads skills from ticket.yaml on the linked PR
6. Fix branch → PR with Fixes #n → review → release
```

## Generating (consumer / support agent)

### Bug

```bash
pnpm dlx @tanstack/intent@latest load @eristack/ai-ticket-generator#ai-ticket-bug
# or
pnpm eristack-ticket bug --package @eristack/… --title "…" --summary "…" …
```

Rules for the generating agent:

- Ask for logs/repro; **do not invent** them
- Prefer warnings from `validateTicket` fixed before send
- Return the file path; do not auto-notify maintainers

### Suggestion

```bash
pnpm dlx @tanstack/intent@latest load @eristack/ai-ticket-generator#ai-ticket-suggest
```

- Run / trust `assessFeasibility` against `ticket.yaml`
- If `unlikely` / `needs-decision`, say so clearly and stop implementation
- Include an `implementationSketch` when `possible` / `partial`

## Maintainer fixer-upper

Open the markdown file in a coding agent. Follow the **Agent handoff** section in the ticket (rendered automatically):

1. Load package Intent skill(s) listed in `ticket.yaml` / ticket body
2. Reproduce from **Steps to reproduce** (or confirm cannot)
3. Implement along **Fix plan** / sketch; keep scope to the package
4. Add/adjust tests; run package `test` + `typecheck`
5. Update package docs if behavior/API changed
6. Leave a short note for the human about residual risk

For suggestions:

| Feasibility | Fixer action |
| --- | --- |
| `possible` | Implement sketch |
| `partial` | Implement + call out edges |
| `needs-decision` | Stop; ask maintainer |
| `unlikely` | Stop; redirect |

## `ticket:check` in CI

```bash
pnpm exec eristack-ticket check
```

Fails the build when any publishable package is missing or has an invalid `ticket.yaml`. Run locally after adding a package:

```bash
pnpm eristack-ticket subscribe --package @eristack/new-pkg
# edit scope / skills
pnpm exec eristack-ticket check
```

## Directory conventions

| Path | Role |
| --- | --- |
| `packages/.../ticket.yaml` | Subscription (committed) |
| `.eristack/tickets/*.md` | Generated tickets (usually local / attached; decide per repo ignore policy) |

Do not commit secrets into ticket logs (tokens, passwords). Redact before write.

## Coordination with other AI packages

| Package | Role |
| --- | --- |
| `@eristack/ai-ticket-generator` | Portable bug/suggestion files (cross-org handoff) |
| `@eristack/ai-knowledge` | recommend / recipes / catalog |

## Maintainer intake (business-libs)

**Primary:** [GitHub issues](https://github.com/eristack/business-libs/issues) — see [GitHub issues](./github-issues.md).

| Step | Action |
| --- | --- |
| 1 | Triage in GitHub (labels, assignment, ask for repro) |
| 2 | Fix with **`Fixes #<n>`** in the PR |
| 3 | Optional internal queue: `planning/backlog.yaml` row with `issue: <n>` for multi-PR work only |

Do **not** duplicate issue bodies into `planning/items/` unless you need a long internal program note unrelated to GitHub.

## Next steps

- [Recipes](./recipes.md)
- [Subscription](./subscription.md)
