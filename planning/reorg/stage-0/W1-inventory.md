# W1 — Package inventory

**Read first:** [`../README.md`](../README.md) rules. **Output:** `planning/reorg/stage-0/out-W1-inventory.md` (only file you may create).

## Goal

One table, one row per publishable package under `packages/`, so the planner can test the grouping in `directive.md` §4.2 against numbers.

## Steps

1. List every `packages/*/*/package.json`. Exclude `private: true` packages and `apps/`.
2. For each, record from `package.json` (read the file, do not guess):
   - `name`, `version`
   - layer folder (the directory under `packages/`)
   - **subpaths**: keys of `exports` other than `"."`, comma-separated
   - **peers**: names in `peerDependencies`, and which are marked optional in `peerDependenciesMeta`
   - **deps**: names in `dependencies`
3. Size: from the package directory run
   `pnpm pack --dry-run --json` is **not** allowed (it may build). Instead run
   `du -sk <pkgdir>/src <pkgdir>/dist 2>/dev/null` and record KB for `src` and `dist` separately. If `dist` is missing write `n/a`. Do not build.
4. Publication state: for each package run `npm view <name> version` (network permission) and record the npm version, or `not on npm` if it errors with E404.
5. Add a final row for each of the following totals: package count; count per layer folder; count with `react` peer; count with `drizzle-orm` peer; count with `express` or `@nestjs/common` peer; count with any `@eristack/*` peer.

## Output format

```
# W1 inventory
Date: <today>  Commit: <git rev-parse --short HEAD>

| package | layer | repo ver | npm ver | subpaths | peers (opt*) | deps | src KB | dist KB |
...

## Totals
...

## Blockers
(none, or list)
```

## Acceptance

- Row count equals the number of non-private packages found in step 1; state that number.
- Every cell traces to a file or command. No cell left empty (use `-` for none, `n/a` for unavailable).
- No file other than the output was created or changed. Run `git status --short` and paste the result at the end.

## Do not

Do not group, rank, or recommend anything. Do not edit any package.
