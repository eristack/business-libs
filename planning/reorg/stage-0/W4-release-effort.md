# W4 — Release and trusted-publishing effort

**Read first:** [`../README.md`](../README.md) rules. **Output:** `planning/reorg/stage-0/out-W4-release-effort.md`.

## Goal

Quantify what the current release setup costs, so the planner can compare it with the consolidated layout.

## Steps

1. Read `.github/workflows/release.yml`, `.github/workflows/ci.yml`, `.changeset/config.json`, root `package.json` scripts `version-packages` and `release`. Summarize in a table: trigger, permissions, secrets used, publish command.
2. Count publishable packages (non-private under `packages/`). Of these, count how many are **not yet on npm** (`npm view <name> version` errors E404; network permission).
3. From `CONTRIBUTING.md` § Releases, list every release rule that exists **because of package count or peer ranges** (quote the line, give the line number). Do not interpret.
4. List all `peerDependencies` that reference another `@eristack/*` package, with the declared range, as a table `package -> peer -> range`.
5. Using public GitHub data only (no token): the last 10 runs of the `Release` workflow, their conclusion, and the date. Use
   `curl -s "https://api.github.com/repos/eristack/business-libs/actions/workflows/331571008/runs?per_page=10"` and parse with `python3 -c`.
6. Count `git log --oneline -- .changeset` commits in the last 90 days (`--since`), and the number of `chore: version packages` commits in that window.

## Output format

```
# W4 release effort
## 1. Workflow summary table
## 2. Package counts (total / not on npm)
## 3. Count-driven rules in CONTRIBUTING (quote + line)
## 4. Inter-package peer ranges table
## 5. Last 10 Release runs
## 6. Changeset/version commit counts (90 days)
## Blockers
```

## Acceptance

Numbers are reproducible: include the command beside each. No recommendations. Paste `git status --short`.
