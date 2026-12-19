---
name: ai-ticket-bug
description: >
  Generate a portable @eristack bug ticket (logs, scenario, repro, fix plan,
  agent handoff) as a markdown file the user can send to maintainers. Use when
  a consumer hits a package bug or wants a fixer-upper file for support.
metadata:
  type: core
  library: '@eristack/ai-ticket-generator'
sources:
  - 'eristack/business-libs:packages/ai/ai-ticket-generator/docs/concepts.md'
  - 'eristack/business-libs:packages/ai/ai-ticket-generator/docs/bug-tickets.md'
---

# Bug tickets

## Goal

Produce a **GitHub issue draft** under `.eristack/tickets/` (`<id>.github-issue.md` +
manifest with `gh issue create`) for [eristack/business-libs](https://github.com/eristack/business-libs/issues).

## Required sections

1. Summary + package + version
2. Scenario (what the user was doing)
3. Steps to reproduce
4. Expected vs actual
5. Logs (paste or `@file`)
6. Suspects (files / APIs)
7. Fix plan (ordered)
8. Agent handoff checklist

## Workflow

1. Confirm which `@eristack/*` package owns the bug (check `ticket.yaml` scope).
2. Gather repro + logs from the user — do not invent stack traces.
3. Draft a concrete fix plan (tests first when possible).
4. Write the ticket:

```bash
pnpm eristack-ticket bug \
  --package @eristack/<name> \
  --title "…" \
  --summary "…" \
  --step "…" \
  --expected "…" \
  --actual "…" \
  --scenario "…" \
  --logs @./error.log \
  --fix-plan "…" \
  --github-only
```

Or `createBugTicket` + `writeTicketFile(cwd, ticket, { githubOnly: true })`.

5. Run the printed **`gh issue create`** command (or paste `.github-issue.md` into a new issue). Package is in the title; label `bug`.
6. **business-libs maintainers:** triage on GitHub; fix with `Fixes #n` in the PR. Use `planning/backlog.yaml` + `issue: n` only for multi-step internal tracking — not a copy of the issue body.
