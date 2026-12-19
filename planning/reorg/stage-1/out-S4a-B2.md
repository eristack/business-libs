# S4a B2 output

Packages: abac, data-grid, epoch, file-manager, hash-chained-ledger. All 10 mapping rows are `backseat-adapter`.

## Done
- JSDoc `@deprecated` on every value export of `./backseat` and `./backseat/store` at definition sites (no entry exceeds 15 symbols; type-only exports skipped).
- Banner after frontmatter in each `docs/backseat.md`.
- Skill annotations: data-grid-core, epoch-adapters, file-manager-adapters, file-manager-core (one each; in code blocks as a trailing `// (deprecated, see docs)` comment).
- Changesets `.changeset/<P>-deprecate-backseat-path.md` x5.

## Verification
`typecheck` and `test` per package pass (run separately: `pnpm --filter @eristack/P run typecheck|test`; tests unmodified). Build ran OK for all.

## Blockers
None. Note: skill code-block annotations edit an existing import line (appending a comment).
