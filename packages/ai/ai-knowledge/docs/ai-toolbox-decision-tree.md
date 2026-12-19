---
title: AI toolbox decision tree
description: When to use ai-knowledge vs ai-ticket-generator
sidebar_position: 8
---

# AI toolbox — which meta package?

Two agent-facing packages. Load `@eristack/ai-knowledge#ai-toolbox` for prompts and checklists.

```text
Start here
    │
    ├─ "What @eristack package for invoices / login / FIFO?"
    │       → @eristack/ai-knowledge (recommend / loadPlan / recipes)
    │
    └─ "File a bug or feature request for maintainers"
            → @eristack/ai-ticket-generator (portable .md ticket + ticket.yaml)
```

Project memory, backlog, and CI are not Eristack packages: use your repo's own planning files, issue tracker, and scripts. (`@eristack/ai-dev` and `@eristack/ai-workflow` are deprecated.)

---

## `@eristack/ai-knowledge`

**Use when:** routing product language to packages, loading canonical cross-cutting guides, authoring recipes.

| Ask | Load |
| --- | --- |
| Build login / money / doc numbers | `#recommend-eristack` |
| Which packages depend on which | `#package-relationships` |
| Horizon A Backseat mock → real API | `#backseat-then-backend` |
| Job + cost sheet + lines | `#document-lines-erp` |
| PATCH version / 409 errors | `#optimistic-document-version`, `#http-errors` |
| Upgrade deps / Backseat peers | `#upgrading-eristack` |
| Stack defaults (Drizzle, Express) | `#stack-defaults`, `#architecture-recommend` |

**Does not:** run CI, store sprint notes, or generate support tickets.

---

## `@eristack/ai-ticket-generator`

**Use when:** a consumer hits a package bug or proposes a feature for **maintainers outside the session**.

```bash
pnpm dlx @tanstack/intent@latest load @eristack/ai-ticket-generator#ai-ticket-bug
pnpm dlx @tanstack/intent@latest load @eristack/ai-ticket-generator#ai-ticket-suggest
```

**Does not:** implement fixes automatically or replace GitHub Issues if your org uses them.

---

## Typical agent session

1. `recommend()` / `#recommend-eristack` (ai-knowledge)
2. Load **one** canonical guide for the task (≤3 files total)
3. Load package skills (`jwt-auth-core`, `qups-line`, …)
4. On maintainer-bound bugs → ai-ticket-generator

See [agent-workflow](./agent-workflow.md) for design targets and docs sync rules.
