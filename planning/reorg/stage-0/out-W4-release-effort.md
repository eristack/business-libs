# W4 release effort

## 1. Workflow summary table

| Source | Trigger | Permissions | Secrets used | Publish command |
| --- | --- | --- | --- | --- |
| `.github/workflows/ci.yml` | **FACT** `on.pull_request.branches: [main]` and `on.push.branches: [main]` (`.github/workflows/ci.yml`) | **FACT** No top-level `permissions:` block (`.github/workflows/ci.yml`) | **FACT** None referenced (`.github/workflows/ci.yml`) | **FACT** None; runs `pnpm check` (PR) or `pnpm check:all` (push / `ci:full` label) (`.github/workflows/ci.yml`) |
| `.github/workflows/release.yml` | **FACT** `on.workflow_run`: workflows `["CI"]`, types `[completed]`; job `if` requires conclusion `success`, event `push`, branch `main`, same repo (`.github/workflows/release.yml`) | **FACT** `contents: write`, `pull-requests: write`, `id-token: write` (`.github/workflows/release.yml`) | **FACT** `secrets.GITHUB_TOKEN` (changesets action + optional `gh release upload`); `secrets.NPM_TOKEN` as `NPM_TOKEN` and `NODE_AUTH_TOKEN` (`.github/workflows/release.yml`) | **FACT** `changesets/action@v1` with `publish: pnpm release` → root script `changeset publish` (`package.json`; `.github/workflows/release.yml`) |
| Root `package.json` scripts | **FACT** Invoked by release workflow via changesets action, not a separate GitHub trigger (`package.json`, `.github/workflows/release.yml`) | — | — | **FACT** `version-packages`: `changeset version && pnpm sync && pnpm install --lockfile-only`; `release`: `changeset publish` (`package.json`) |

**Changesets config (read with step 1):** **FACT** `access`: `public`, `baseBranch`: `main`, `ignore`: `["@eristack/web"]`, `updateInternalDependencies`: `patch`, `___experimentalUnsafeOptions_WILL_CHANGE_IN_PATCH.onlyUpdatePeerDependentsWhenOutOfRange`: `true` (`.changeset/config.json`).

## 2. Package counts (total / not on npm)

| Metric | Count | Command |
| --- | ---: | --- |
| Publishable under `packages/` (no `"private": true` in `package.json`) | 70 | `python3 -c "import json; from pathlib import Path; print(sum(1 for p in Path('packages').rglob('package.json') if not json.loads(p.read_text()).get('private')))"` |
| Not yet on npm (`npm view <name> version` → E404) | 0 | Same package list; per name: `npm view <name> version` (script looped all 70 names; none returned E404) |

## 3. Count-driven rules in CONTRIBUTING (quote + line)

From `CONTRIBUTING.md` section `## Releases` only (`CONTRIBUTING.md` lines 100–115).

| Line | Quote |
| ---: | --- |
| 108 | `- **One package per changeset file**; the body describes only that package.` |
| 109 | `- **\`patch\` on 0.x.** A \`minor\` on \`0.1.x\` becomes \`0.2.0\`, falls outside every \`^0.1.0\` peer range, and Changesets then major-bumps all peer dependents (\`onlyUpdatePeerDependentsWhenOutOfRange\`). \`pnpm check\` rejects it.` |
| 110 | `- **Intentional minor (peer cohort):** find every range that would exclude the new version (\`rg '"@eristack/<name>":' packages --glob package.json\`), bump those peer ranges and add a changeset per affected package in the same release train, then merge.` |
| 113 | `**After a Version Packages merge**, a long-lived branch still holding consumed \`.changeset/*.md\` files must: merge \`origin/main\`, accept main's deletion of those files, keep main's versions/changelogs, run \`pnpm sync\` for \`src/generated/*\` conflicts, \`pnpm install\` if peers moved, then add new changesets only for commits after the release.` |

## 4. Inter-package peer ranges table

**FACT** From `peerDependencies` in each `packages/**/package.json` where the peer name starts with `@eristack/`:

`python3` script: iterate `Path('packages').rglob('package.json')`, emit rows for `peerDependencies` keys matching `@eristack/*`.

| package | peer | range |
| --- | --- | --- |
| @eristack/abac | @eristack/backseat | ^0.1.0 |
| @eristack/backseat | @eristack/abac | ^0.2.0 |
| @eristack/backseat | @eristack/data-grid | ^0.2.0 |
| @eristack/backseat | @eristack/doc-transitions | ^0.1.0 |
| @eristack/backseat | @eristack/entity-id | ^0.1.0 |
| @eristack/backseat | @eristack/epoch | ^0.1.0 |
| @eristack/backseat | @eristack/jwt-auth | ^0.4.0 |
| @eristack/backseat | @eristack/pbac | ^0.2.0 |
| @eristack/backseat | @eristack/qups | ^0.3.0 |
| @eristack/backseat | @eristack/rbac | ^0.2.0 |
| @eristack/backseat | @eristack/timestamp | ^0.1.0 |
| @eristack/comms | @eristack/entity-id | ^0.1.0 |
| @eristack/currency-pair | @eristack/money | ^0.3.0 |
| @eristack/data-grid | @eristack/backseat | ^0.1.0 |
| @eristack/data-grid | @eristack/money | ^0.3.0 |
| @eristack/data-grid | @eristack/timestamp | ^0.1.0 |
| @eristack/doc-number | @eristack/backseat | ^0.1.0 |
| @eristack/doc-number | @eristack/data-grid | ^0.2.0 |
| @eristack/doc-number | @eristack/entity-id | ^0.1.0 |
| @eristack/doc-number | @eristack/timestamp | ^0.1.0 |
| @eristack/doc-shell | @eristack/design-system | ^0.1.0 |
| @eristack/doc-shell | @eristack/multitab | ^0.2.0 |
| @eristack/doc-transitions | @eristack/pbac | ^0.2.0 |
| @eristack/drizzle | @eristack/backseat | ^0.1.0 |
| @eristack/drizzle | @eristack/doc-number | ^0.3.5 |
| @eristack/drizzle | @eristack/entity-id | ^0.1.0 |
| @eristack/drizzle | @eristack/epoch | ^0.1.0 |
| @eristack/drizzle | @eristack/jwt-auth | ^0.4.6 |
| @eristack/drizzle | @eristack/rbac | ^0.2.3 |
| @eristack/epoch | @eristack/backseat | ^0.1.0 |
| @eristack/file-manager | @eristack/backseat | ^0.1.0 |
| @eristack/file-manager | @eristack/entity-id | ^0.1.0 |
| @eristack/filter-builder | @eristack/data-grid | ^0.2.0 |
| @eristack/filter-builder | @eristack/form-ui | ^0.1.0 |
| @eristack/financial-ledger | @eristack/backseat | ^0.1.0 |
| @eristack/financial-ledger | @eristack/hash-chained-ledger | ^0.1.0 |
| @eristack/financial-ledger | @eristack/money | ^0.3.0 |
| @eristack/fiscal-calendar | @eristack/timestamp | ^0.1.0 |
| @eristack/form-ui | @eristack/design-system | ^0.1.0 |
| @eristack/form-ui | @eristack/money | ^0.3.0 |
| @eristack/form-ui | @eristack/percent | ^0.1.0 |
| @eristack/form-ui | @eristack/timestamp | ^0.1.0 |
| @eristack/hash-chained-ledger | @eristack/backseat | ^0.1.0 |
| @eristack/hash-chained-ledger | @eristack/entity-id | ^0.1.0 |
| @eristack/jwt-auth | @eristack/backseat | ^0.1.0 |
| @eristack/jwt-auth | @eristack/data-grid | ^0.2.0 |
| @eristack/jwt-auth | @eristack/entity-id | ^0.1.0 |
| @eristack/line-grid | @eristack/form-ui | ^0.1.0 |
| @eristack/line-grid | @eristack/money | ^0.3.0 |
| @eristack/line-grid | @eristack/qups | ^0.3.0 |
| @eristack/list-shell | @eristack/data-grid | ^0.2.0 |
| @eristack/list-shell | @eristack/design-system | ^0.1.0 |
| @eristack/master-detail | @eristack/list-shell | ^0.1.0 |
| @eristack/opinion | @eristack/pbac | ^0.2.0 |
| @eristack/opinion | @eristack/rest | ^0.1.0 |
| @eristack/outbox | @eristack/entity-id | ^0.1.0 |
| @eristack/payment-manager | @eristack/backseat | ^0.1.0 |
| @eristack/payment-manager | @eristack/entity-id | ^0.1.0 |
| @eristack/payment-manager | @eristack/money | ^0.3.0 |
| @eristack/pbac | @eristack/backseat | ^0.1.0 |
| @eristack/policy-ui | @eristack/pbac | ^0.2.0 |
| @eristack/policy-ui | @eristack/rbac | ^0.2.0 |
| @eristack/qups | @eristack/backseat | ^0.1.0 |
| @eristack/qups | @eristack/entity-id | ^0.1.0 |
| @eristack/qups | @eristack/money | ^0.3.0 |
| @eristack/rbac | @eristack/backseat | ^0.1.0 |
| @eristack/rounding-policy | @eristack/money | ^0.3.0 |
| @eristack/stock-movement | @eristack/backseat | ^0.1.0 |
| @eristack/stock-movement | @eristack/hash-chained-ledger | ^0.1.0 |
| @eristack/tax | @eristack/money | ^0.3.0 |
| @eristack/unlocode | @eristack/iso-3166 | ^0.1.0 |
| @eristack/valuations | @eristack/backseat | ^0.1.0 |
| @eristack/valuations | @eristack/entity-id | ^0.1.0 |
| @eristack/valuations | @eristack/hash-chained-ledger | ^0.1.0 |
| @eristack/valuations | @eristack/money | ^0.3.0 |

**FACT** Row count: 75 (same `python3` script stderr `COUNT 75`).

## 5. Last 10 Release runs

**FACT** `curl -s "https://api.github.com/repos/eristack/business-libs/actions/workflows/331571008/runs?per_page=10" | python3 -c "…"` (prints `conclusion`, `created_at`, `id` per run):

| conclusion | created_at (UTC) | run id |
| --- | --- | --- |
| success | 2026-12-19T05:08:33Z | 50447160503 |
| success | 2026-12-19T02:45:24Z | 50433514882 |
| success | 2026-11-05T03:29:58Z | 41961962301 |
| success | 2026-11-05T03:04:22Z | 41959252262 |
| success | 2026-11-05T02:40:36Z | 41956745420 |
| success | 2026-11-02T04:57:11Z | 41391242580 |
| success | 2026-11-02T04:41:54Z | 41389901048 |
| success | 2026-11-02T04:11:58Z | 41387116685 |
| success | 2026-10-29T05:21:28Z | 40822924214 |
| success | 2026-10-23T17:50:19Z | 39998350860 |

## 6. Changeset/version commit counts (90 days)

| Metric | Count | Command |
| --- | ---: | --- |
| Commits touching `.changeset` | 126 | `git log --oneline --since="90 days ago" -- .changeset \| wc -l` |
| Commits matching grep `chore: version packages` | 29 | `git log --oneline --since="90 days ago" --grep="chore: version packages" \| wc -l` |

## Blockers

(none)
## Planner review note (2026-12-19)

- FACT: run 50447160503 is `run_attempt: 2`, concluded `success` at 05:29Z. Attempt 1 failed at 05:09Z (`npm E404` on PUT `@eristack/money`; 8 packages unpublished). The owner re-ran after replacing the token. The table in section 5 shows the final state only and hides the failed first attempt.
- FACT: after the re-run, npm shows money 0.3.7, percent 0.1.3, ai-knowledge 0.1.28, qups 0.3.6, data-grid 0.2.7 (checked with `npm view`).
- Consequence: the band-aid token worked. Trusted Publishing migration is now hardening, not an emergency.
- Reviewed: counts in sections 2 and 6 accepted; "0 not on npm" is consistent with all 70 packages having been published.
