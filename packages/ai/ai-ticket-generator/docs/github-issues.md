---
title: GitHub issues
description: Use eristack-ticket as a report generator, then gh issue create on business-libs
sidebar_position: 3
---

# GitHub issues

**business-libs** tracks consumer bugs and API suggestions as **[GitHub issues](https://github.com/eristack/business-libs/issues)**. `@eristack/ai-ticket-generator` still builds the facts; the deliverable is a **GitHub issue body**, not a private `planning/items/` copy.

## Consumer flow

```bash
pnpm dlx @tanstack/intent@latest load @eristack/ai-ticket-generator#ai-ticket-bug

pnpm eristack-ticket bug \
  --package @eristack/primitives \
  --title "parsePercent accepts NaN%" \
  --summary "…" \
  --version 0.1.2 \
  --step "…" \
  --expected "PercentParseError" \
  --actual "{ ratio: 'NaN' }" \
  --github-only
```

CLI output includes:

| Field | File |
| --- | --- |
| Issue body | `.eristack/tickets/<id>.github-issue.md` |
| Title, labels, `gh` command | `.eristack/tickets/<id>.github-issue.json` |

Open the issue (maintainer or reporter with repo access):

```bash
# paste the ghCommand from the JSON, or:
pnpm exec eristack-ticket issue --manifest .eristack/tickets/<id>.github-issue.json
# then run the printed command
```

Labels applied: `bug` or `enhancement` (package name is already in the issue title).

## Maintainer flow

1. Triage in **GitHub** — comment, ask for repro, assign.
2. Fix on a branch; PR description **`Fixes #123`**.
3. **Optional:** for large internal programs, add a `planning/backlog.yaml` row with `issue: 123` (no `planning/items/` duplicate required).
4. Close the issue when the release containing the fix ships (or when the PR merges, your choice).

## Portable `.md` (optional)

Default `bug` / `suggest` writes **both** the legacy portable attach file and the GitHub issue files. Use:

- `--github-only` — issue files only (recommended before `gh issue create`)
- `--no-github` — portable attach only (email / offline handoff)

## Templates

Repo issue forms live under `.github/ISSUE_TEMPLATE/`; they point here for the CLI path.