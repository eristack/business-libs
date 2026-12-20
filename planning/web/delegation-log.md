# Delegation log (Claude to Cursor Composer)

Purpose: data on how much work Composer takes off Claude for the web renewal.

## Method
- **Composer tokens:** exact, from the `usage` block of `cursor-agent --output-format json`.
- **Claude spec tokens:** estimated from the spec file size (characters / 4).
- **Claude review tokens:** estimated from what Claude read back (diff stat lines read, commands rerun); rough.
- **Avoided Claude output tokens:** estimated as diff characters added / 4, the cost of Claude writing the same diff itself.
- Claude's own totals are not directly observable, so every Claude figure is an estimate. Composer figures are exact.
- Review is never skipped: acceptance commands are rerun by Claude and source changes are read.

## Runs
| # | Task | Spec file | Composer in/out tokens | Diff (files, +lines) | Est. Claude spec tokens | Est. Claude review tokens | Est. avoided Claude output tokens | Corrections | Result |
|---|------|-----------|------------------------|----------------------|-------------------------|---------------------------|-----------------------------------|-------------|--------|
| 1 | Foundation: next-intl en/id, shadcn-style ui kit, configurable site and contact, shell, localized SEO | `spec1.md` (5,230 chars) | in 45,649 / out 19,538 (4,783 reasoning); cache read 1,511,680 | 40 files, 1,073 lines added (lockfile excluded), ~34.5k chars | ~1,300 | ~7,000 (acceptance reruns, `pnpm build`, read of 8 core files, eslint fix) | ~8,600 | 0 Composer corrections; 1 Claude fix (restored `eslint-config-next/typescript` rules dropped by the config rewrite) | typecheck, lint, test, build green |
| 2 | Generated site-data layer (packages, docs index, mapping, stats) + sync wiring | `spec2.md` (3,253 chars) | in 41,884 / out 6,963 (2,558 reasoning); cache read 453,120 | 5 files, 346 lines (JSON excluded), ~10.5k chars | ~800 | ~3,000 (reran sync/check, validated JSON, read stats, wired sync.mjs myself) | ~2,600 | 0 Composer corrections | sync --check, pnpm check, typecheck green |
| 3 | Home + Philosophy pages (en/id), CodeBlock, copy from spec | `spec3.md` (6,179 chars) | in 28,607 / out 13,403 (3,535 reasoning); cache read 597,632 | 16 files, 733 lines, ~28.2k chars | ~1,500 | ~4,500 (verified the code samples by running them, build, curl en/id/hreflang, read hero + id messages) | ~7,000 | 0 Composer corrections; 3 Claude fixes (2 wrong output comments in my own spec, nav link to /philosophy) | typecheck, lint, test, build green; en/id 200 |

## Reading the data
- Run 1: on output tokens alone the saving is small (about 8.6k avoided vs about 8.3k spent on spec and review). The real saving is elsewhere: Composer did the exploration and file moves (about 1.5M cache-read tokens that Claude never carried), and Composer tokens are cheaper than Claude tokens. Treat the net benefit as cost and context, not output tokens.
- Run 3: verifying the code samples by running them caught two errors in my own spec (`toString()` prints `133.2 USD`, not `133.20 USD`). Specs I write need the same verification as code Composer writes.
- Delegation pays more as specs get reused (same pattern across many pages) and less for one-off scaffolding like this.
