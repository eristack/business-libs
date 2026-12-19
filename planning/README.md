# Planning

Everything about **what to build next** lives here. Shipped truth lives in package docs; history lives in [`../archive/`](../archive/).

| File | Holds |
| --- | --- |
| [`roadmap.md`](./roadmap.md) | Principles, layers, Features gate, what we are not doing |
| [`backlog.yaml`](./backlog.yaml) | **The** work queue — bugs, suggestions, packages, improvements |
| [`ideas.md`](./ideas.md) | Unpromoted `@eristack/*` package candidates |
| `items/` | Optional long-form notes for an internal backlog row (not a duplicate of GitHub issues) |
| `wip/<topic>/` | Scratch notes while an item is in progress — deleted when it ships |

## Work loop (human or agent)

1. **Pick** — first `status: open` item in `backlog.yaml` by `priority` (1 = soonest). Set it `in-progress`.
2. **Notes (optional)** — for multi-step work, copy [`wip/_template.md`](./wip/_template.md) to `wip/<id>/overview.md`.
3. **Ship** — code + package docs + skill + recipe in small commits (see [`../CONTRIBUTING.md`](../CONTRIBUTING.md) § Definition of done).
4. **Close** — remove the item from `backlog.yaml` (and its `items/` file + `wip/<id>/`) in the final commit. Git history is the record; move a detail file to `archive/tickets/` only if it explains a decision worth keeping.

## Intake

| Source | Do |
| --- | --- |
| Bug or suggestion against `@eristack/*` | **[GitHub issue](https://github.com/eristack/business-libs/issues)** — body from `@eristack/ai-ticket-generator` (`--github-only` + `gh issue create`). Fix with `Fixes #n` in the PR. |
| Multi-PR / internal program | Optional `backlog.yaml` row with `issue: <number>` and/or `detail: items/…` |
| Package idea | Row in `ideas.md`; promote to `backlog.yaml` with `kind: package` when scheduled |
| Audit finding | Backlog row directly — no separate audit folder |

`pnpm check --repo` validates ids, statuses, and `detail` paths.
