# S4a B1 output

Packages: doc-number, financial-ledger, qups, stock-movement, valuations.

| Package | Annotated | Docs banner | Changeset | build | typecheck | test |
| --- | --- | --- | --- | --- | --- | --- |
| doc-number | done | done | done | ok | TS7016 (data-grid dist has no .d.ts) | 22 passed, 1 skipped |
| financial-ledger | done | done | done | TS7016 (hash-chained-ledger dist) | same | 5 passed, 1 skipped |
| qups | done | done | done | ok | ok | 22 passed, 1 skipped |
| stock-movement | done | done | done | TS7016 (hash-chained-ledger dist) | same | 5 passed, 1 skipped |
| valuations | done | done | done | TS7016 (hash-chained-ledger dist) | same | 23 passed, 9 skipped |

Non-comment added lines: 0. Removed lines: 2 JSDoc one-liners in doc-number `seed-formats.ts`, rewritten as multi-line JSDoc with the original text kept.

Symbols annotated: every function/const exported through `src/backseat/index.ts` and `src/backseat/store/index.ts` at its definition site. Re-exports of `createBackseatLedgerStore` (from `@eristack/hash-chained-ledger/backseat`) are skipped: they are defined in another package. Route factories (`create*Routes`, `registerDocNumberRestRoutes`) are not exported from the entries and are skipped. No entry exports more than 15 symbols.

Docs: the banner is placed directly after the frontmatter, because placing it above the frontmatter would break `title:`/`description:` parsing. No skill file references the `/backseat` path, so none was annotated.

## Blockers

- `typecheck`/`build` (dts step) fail with TS7016 for imports of `@eristack/hash-chained-ledger` and `@eristack/data-grid`. Their `dist/` has no declaration files. This is environmental (other packages' dist, one is in batch B2) and not caused by comment-only edits. Needs a planner-run full `pnpm build`. Tests pass unmodified.
