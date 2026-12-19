# Planning

Everything about **what to build next** lives here. Shipped truth lives in package docs; history lives in [`../archive/`](../archive/).

| File | Holds |
| --- | --- |
| [`roadmap.md`](./roadmap.md) | Principles, layers, Features gate, what we are not doing |
| [`backlog.yaml`](./backlog.yaml) | **The** work queue — bugs, suggestions, packages, improvements |
| [`ideas.md`](./ideas.md) | Unpromoted `@eristack/*` package candidates |
| `items/` | Long-form detail for a backlog item (consumer tickets land here) |
| `wip/<topic>/` | Scratch notes while an item is in progress — deleted when it ships |

## Work loop (human or agent)

1. **Pick** — first `status: open` item in `backlog.yaml` by `priority` (1 = soonest). Set it `in-progress`.
2. **Notes (optional)** — for multi-step work, copy [`wip/_template.md`](./wip/_template.md) to `wip/<id>/overview.md`.
3. **Ship** — code + package docs + skill + recipe in small commits (see [`../CONTRIBUTING.md`](../CONTRIBUTING.md) § Definition of done).
4. **Close** — remove the item from `backlog.yaml` (and its `items/` file + `wip/<id>/`) in the final commit. Git history is the record; move a detail file to `archive/tickets/` only if it explains a decision worth keeping.

## Intake

| Source | Do |
| --- | --- |
| Consumer ticket from `@eristack/ai-ticket-generator` (`.eristack/tickets/*.md`) | Copy into `items/`, add a backlog row with `detail: items/<file>.md` |
| Package idea | Row in `ideas.md`; promote to `backlog.yaml` with `kind: package` when scheduled |
| Audit finding | Backlog row directly — no separate audit folder |

`pnpm check:planning` validates ids, statuses, and `detail` paths.
