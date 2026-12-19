# S2 output — repo checks

Files: `tooling/checks/{peers.mjs,peers-baseline.json,size.mjs,mapping.mjs}`, `tooling/check.mjs` (3 entries), `CONTRIBUTING.md` (3 rows in the Commands table; it has no per-check table).

## Peer baseline counts (FACT: `node tooling/checks/peers.mjs --write-baseline`, 34 keys)

| Rule | Found | W12 expected | Difference |
| --- | ---: | ---: | --- |
| a | 3 | 3 | none: `doc-number -> @eristack/rest`; `hash-chained-ledger -> better-sqlite3`, `@internal/test-harness` (both in `src/testing/hcl-harness.ts`) |
| b | 22 | 5 | +17. W12 listed `opinion -> rest, pbac` and `valuations` x3. Today only `opinion -> pbac` remains of those; `valuations` and `opinion -> rest` are gone. The new keys are mostly `@eristack/entity-id`/`money`/`timestamp`/`data-grid` peers used by a subset of subpaths (for example `financial-ledger -> money`, which `./drizzle` does not use). Also `feedback -> react`. Full list: `peers-baseline.json`. |
| c | 1 | 1 | SCC is `access,backseat,business,runtime` (W12 expected `runtime`/`access`). `backseat` is its own group per the order's rule. |
| d | 8 | 8 | none: command-palette, doc-shell, feedback, filter-builder, form-ui, line-grid, list-shell, master-detail |

INFERENCE: the rule (b) difference comes from the order's literal algorithm. Every peer is checked, and "proper subset" is measured against all resolvable non-css/json subpaths, including `./testing` and `./backseat`. W12's 5 came from a narrower scan.

## Size waivers (Option A, FACT: `node tooling/checks/size.mjs`, 264 ESM entries measured, 0 packages skipped)

- Waived (> 32 KB): `@eristack/ai-knowledge` `.` = 164.5 KB. This is the only waiver; no other entry exceeds 32 KB.
- Warnings (> 12 KB, exit 0): ai-ticket-generator `.` 25.3, backseat `./react` 17.2, jwt-auth `.` 13.1, money `./drizzle` 13.6, oauth `./client` 26.1, qups `./drizzle` 25.3.

## Mapping

- `node tooling/checks/mapping.mjs`: OK, **265 rows**, 265 current exports across 70 packages (all rules 1-6 pass).
- `--new` is implemented and not wired. It currently fails because the group packages (`@eristack/business`, and so on) do not exist yet. That is expected.

## Verification

1. `node tooling/checks/peers.mjs` exits 0 with the baseline (`34 baselined violations`). With `PEERS_BASELINE=/tmp/empty.json` it exits 1 and lists the baselined entries as `new violation: ...`.
2. `mapping.mjs` OK, 265 rows.
3. `dist/` is present, so `size.mjs` ran: OK.
4. `pnpm check` exit 0, ends with `✓ check passed`. The "peer lint", "mapping table" and "size budget" steps are all green.
5. `git status --short`:
```
 M CONTRIBUTING.md
 M tooling/check.mjs
?? tooling/checks/mapping.mjs
?? tooling/checks/peers-baseline.json
?? tooling/checks/peers.mjs
?? tooling/checks/size.mjs
```
(plus this file, `planning/reorg/stage-1/out-S2.md`, which `git status` did not list when it was run.)

## Notes

- Rule (a) scans `src/` only and excludes `*.test.*`, `__tests__` and `tests/`. `src/testing/` is included, which is why `hash-chained-ledger` is flagged.
- Rule (b) subpaths that map to `.css`/`.json` or `./package.json` are skipped. No code subpath failed to resolve.
- Rule (c) also counts `dependencies` edges, not only peers.
- Import extraction uses a regex over comment-stripped source. It is not a TypeScript parser.

## Blockers

None. The rule (b) count difference above is for planner review.
