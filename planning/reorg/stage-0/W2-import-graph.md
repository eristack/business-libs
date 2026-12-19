# W2 — Subpath-level import graph and cycles

**Read first:** [`../README.md`](../README.md) rules. **Output:** `planning/reorg/stage-0/out-W2-import-graph.md`. You may also create scratch files under `/tmp/` only.

## Goal

Show which `@eristack/*` package (and subpath) imports which, from **source**, so the planner can test whether the proposed groupings in `directive.md` §4.2 would create cross-group cycles.

## Steps

1. For every package under `packages/*/*/src` (exclude `*.test.*`, `*.spec.*`, `__tests__`, and `testing/` folders in a **separate** pass, see step 4), find imports and dynamic imports of `@eristack/<pkg>` or `@eristack/<pkg>/<subpath>`.
   Suggested command (adapt if needed):
   `rg -n --no-heading "(from|import\()\s*['\"]@eristack/[^'\"]+['\"]" packages/*/*/src --glob '!**/*.test.*' --glob '!**/*.spec.*' --glob '!**/__tests__/**'`
2. Record edges as `importer-package (file path) -> target-package/subpath`. Also tag each edge `static` or `dynamic` (dynamic = `import(` form) and `type-only` when the statement is `import type` / `export type`.
3. Build package-level edge list (importer package -> target package), deduplicated, with counts. Then list all **cycles** at package level. A cycle is a path A -> ... -> A. Use a small throwaway script in `/tmp/` (Node is available); paste the script in the output.
4. Repeat steps 1–3 for test-only code (files matching test patterns or under `testing/`) and report it as a **separate** section. Do not mix with step 3.
5. Also list `peerDependencies` edges between `@eristack/*` packages (from `package.json`) as a second edge set and report cycles in that set too.

## Output format

```
# W2 import graph
Date / commit

## Method (exact commands + script)
## A. Source import edges, package level (counts, static/dynamic/type-only)
## B. Cycles in A (list each cycle as A -> B -> ... -> A with one example file per edge)
## C. Test-only edges and cycles
## D. Peer-dependency edges and cycles
## E. Hub packages: for the 10 packages with the highest in-degree and the 10 with highest out-degree (A only)
## Blockers
```

## Acceptance

- Edge counts add up: show the total number of import statements matched and that the sum over deduplicated edges equals it.
- Every cycle lists at least one concrete file and line per edge.
- No file other than the output was created or changed in the repo. Paste `git status --short`.

## Do not

Do not propose fixes, groupings, or renames. Do not edit any source.
