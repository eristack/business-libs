# Step 7: Tiga dry run (read-only)

**FACT:** `tiga-sekawan-erp` was only read (grep over source, `package.json`, docs; no copy modified, nothing installed). Every `@eristack/*` string was resolved against `mapping.yaml` and the current `exports` of `packages/*/*`.

| Result | Count |
| --- | ---: |
| Distinct specifiers | 151 |
| Occurrences | 1793 |
| Map to a current export (mechanical codemod) | 1601 |
| `@eristack/backseat` root (needs per-symbol rewrite) | 124 |
| No mapping row (see below) | ~68 occurrences / 22 specifiers |

## backseat root (124 occurrences, 36 files)
**FACT:** 21 import statements are A-only, 11 B-only, 4 mixed. A names move to `@eristack/runtime/store`; B names (`Backseat`, `BackseatHandlerContext`, `BackseatResponse`, `createBackseat`, `BackseatSeedSource`, `HttpMethod`) stay on `@eristack/backseat`. The codemod must split mixed imports by the 24 class-A names (+ `BackseatSnapshot`) in `stage-0/out-W13-naming.md`. The old `@eristack/backseat/{adapters,client,drizzle,express,nest,ports}` subpaths are gone: rewrite to `@eristack/runtime/store/<sub>` (mapping rows are `port`).

## No mapping row
**FACT:** `@eristack/ai-workflow` (15), `feature` (12), `feature-job` (7), `qa-panel` (5), `concurrency` (4), `feature-invoice` (3), `fx-rate` (3), `ai-dev` (3), `feature-cost-sheet` (2), `feature-partner` (2), plus 2 `.../dist/chunk-*.js` deep imports (`doc-number`, `jwt-auth`). **INFERENCE:** these are packages outside the current repo scope (not in `packages/*`), so the reorg does not move them; the two `dist/chunk-*` paths are accidental deep imports and must be replaced by public subpaths.

## Decision for the owner (not technical)
Tiga's use of the unmapped `@eristack/*` packages: keep as is, or confirm they are intentionally outside the consolidation.
