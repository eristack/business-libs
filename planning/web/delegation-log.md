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
