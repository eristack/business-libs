# W5 — Consumer usage

**Status: BLOCKED on owner input.** Do not start until the owner fills the box below.

## Owner input needed

```
Consumer repos / paths on this machine (absolute paths), e.g. Tiga Sekawan:
-
-
```

## Goal

For each consumer, list which `@eristack/*` packages and subpaths it imports and which versions it pins. Purpose: size the compatibility contract suite and set codemod priorities under the distributor principle (`directive.md` §4.4a). Shims are permanent, so this is **not** about setting a sunset date.

## Steps (once unblocked)

1. For each consumer path, read `package.json` files (all workspaces) and list every `@eristack/*` dependency with its range and its dependency kind.
2. `rg -n --no-heading "['\"]@eristack/[^'\"]+['\"]"` in the consumer's source (exclude `node_modules`, `dist`, lockfiles). Aggregate counts per `package/subpath`.
3. Also check `apps/web` in this repo the same way (this one needs no owner input).

## Output: `planning/reorg/stage-0/out-W5-consumers.md`

```
# W5 consumers
## <consumer> — pinned ranges (table)
## <consumer> — imports by package/subpath (count)
## apps/web — imports by package/subpath (count)
## Totals: distinct packages used per consumer
## Blockers
```

## Acceptance

Totals reconcile with the tables. Nothing modified in any consumer repo (read-only). Paste `git status --short` for each consumer repo to prove it.
