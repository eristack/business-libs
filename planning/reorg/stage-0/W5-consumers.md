# W5 — Consumer usage sample

**Read first:** [`../README.md`](../README.md) rules. **Output:** `planning/reorg/stage-0/out-W5-consumers.md` (only file you may create in `business-libs`). You may read, but must never modify, the consumer repo.

**Consumer repo (read-only):** `/Users/michaellam/Desktop/CVentures/tiga-sekawan-erp`

## Goal

A real-world sample of which `@eristack/*` packages and subpaths a live consumer uses. Purpose: test the proposed consolidated groups against real usage (do they split a package that is always used together?), and answer one decision question: **does the consumer use backseat?** Not about compatibility or a sunset date; old names are being deprecated (`directive.md` §4.4a).

## Steps

1. Find every `package.json` in the consumer (exclude `node_modules`). For each, list every `@eristack/*` dependency, its range, and its dependency kind (dependencies / devDependencies / peerDependencies).
2. Count imports by `package/subpath`:
   `rg -n --no-heading "['\"]@eristack/[^'\"]+['\"]" <consumer> --glob '!**/node_modules/**' --glob '!**/dist/**' --glob '!**/pnpm-lock.yaml'`
   Aggregate: `package/subpath -> number of import statements`, and `package -> number of distinct files`.
3. **Backseat:** list every file that references `@eristack/backseat` or any `.../backseat` or `.../backseat/store` subpath, with line numbers. State plainly: *uses backseat in production code: yes/no; only in dev/seed/test code: yes/no.*
4. Do the same aggregation for `apps/web` in `business-libs` (one extra section).
5. Co-usage: for each pair of `@eristack/*` packages that appear together in the same source file, count files (top 20 pairs). This shows which packages are consumed together.

## Output format

```
# W5 consumers
Date / business-libs commit / consumer git commit (git -C <consumer> rev-parse --short HEAD)

## Tiga Sekawan — declared dependencies (table)
## Tiga Sekawan — imports by package/subpath (table, descending)
## Tiga Sekawan — packages never imported though declared (list)
## Backseat usage (files and lines, plus the yes/no statements)
## apps/web — imports by package/subpath
## Co-usage pairs (top 20)
## Totals: distinct packages used, distinct subpaths used
## Blockers
```

## Acceptance

Totals reconcile with the tables. `git -C /Users/michaellam/Desktop/CVentures/tiga-sekawan-erp status --short` is pasted before and after and is identical (proves read-only). Do not recommend anything.
