# Contributing

The one guide for working in this repo — humans and AI agents follow the same rules. Product overview: [`README.md`](./README.md). Agent entry point: [`AGENTS.md`](./AGENTS.md).

## Setup

```bash
pnpm install        # pnpm@10 only (packageManager pins the version) — never npm
pnpm build
pnpm web            # site at http://127.0.0.1:3000
```

`sh: next: command not found` or missing `tsup`/`turbo` means a broken install — rerun `pnpm install` from the repo root. Agents: run `pnpm install` with full permissions only; a sandboxed install can half-delete `node_modules` for everyone.

## Repo layout

| Path | Holds |
| --- | --- |
| `packages/<layer>/<name>/` | Publishable `@eristack/*` libraries — `src/`, `tests/`, `docs/`, `skills/`, `ticket.yaml` |
| `apps/web` | Public site; renders every package's `docs/` (no duplicated markdown) |
| `planning/` | Roadmap, the `backlog.yaml` work queue, package ideas, WIP notes — see [`planning/README.md`](./planning/README.md) |
| `tooling/` | Repo-only scripts: `check.mjs`, `sync.mjs`, `checks/`, shared tsup/vitest config, `@internal/test-harness` |
| `archive/` | Read-only history — never wire from it |
| `_artifacts/` | TanStack Intent domain map + skill spec |
| `.changeset/` | Pending release notes |

Layers (lower never imports higher): primitive → registries → capability → service → infrastructure → ui → features (empty) → ai. Details: [`planning/roadmap.md`](./planning/roadmap.md).

## Commands

| Command | Does |
| --- | --- |
| `pnpm check` | **The gate.** Repo checks → turbo build/typecheck/test on packages affected vs `origin/main` → export maps, ticket subscriptions, integration coverage. PR CI runs exactly this. |
| `pnpm check:all` | Same on every package (CI on `main`, PR label `ci:full`) |
| `pnpm check --repo` | Repo checks only — seconds, no build |
| `node tooling/checks/peers.mjs` | Peer lint (rules a–d) ratcheted by `tooling/checks/peers-baseline.json`; `--write-baseline` regenerates it |
| `node tooling/checks/size.mjs` | Size budget on built ESM entries: warn > 12 KB, fail > 32 KB (waivers in the file); needs `dist/` |
| `node tooling/checks/mapping.mjs` | Validates `planning/reorg/mapping.yaml` against every package's `exports` |
| `pnpm sync` | Regenerate every committed artifact: docs `_meta.json`, README package table, ai-knowledge catalog + `knowledge/` → `docs/` copies, `AGENTS.md` skill map. `pnpm sync --check` fails on drift. |
| `pnpm test:integration` | Drizzle sqlite integration suites only |
| `node packages/groups/schema/dist/cli.js generate --cwd packages/groups/<pkg>` | Regenerate that package's Drizzle tables and Prisma fragments after editing `schema/*.schema.ts`. Never hand-edit generated files; `pnpm check` fails on drift. |
| `ERISTACK_PRISMA_TEST_PG_URL=postgres://localhost:5432/<scratch-db> pnpm --filter <pkg> exec vitest run prisma` | Runs a package's Prisma integration suites on real Postgres (one throwaway schema per test client) instead of SQLite. CI sets it (Postgres service) for the whole `pnpm check`, which then also runs the schema parity check. Locally, export it before `pnpm check` to do the same. |
| `pnpm changeset` | Add a release note |
| `pnpm --filter @eristack/<name> test` | One package |

If CI fails on drift, the fix is always `pnpm sync` (generated files) or `pnpm install` (lockfile) — then commit the result.

## Work loop

1. Pick the top `open` item in [`planning/backlog.yaml`](./planning/backlog.yaml) (or the task you were given).
2. Branch from `main` (GitHub Flow; no long-lived `dev` branch).
3. Implement in small commits (see § Commits).
4. Meet the definition of done below; `pnpm check` green.
5. Remove the backlog row in the final commit. Open a PR into `main`.

## Definition of done

A package change is done when **all** of these land in the same branch:

1. **Code + tests** on real paths — Drizzle integration test when a store changes (`tests/drizzle.integration.test.ts`, `describe.skipIf(!canUseBetterSqlite())`, helpers from `@internal/test-harness`). No trivial tests.
2. **Package docs** — `packages/<layer>/<name>/docs/` is the source of truth; every page has `title:` + `description:` frontmatter.
3. **Intent skill** — `skills/**/SKILL.md` updated when APIs/defaults/guidance change. Frontmatter keys: `name`, `description`, `metadata`, `sources` (no `library_version`).
4. **ai-knowledge** — `packages/ai/ai-knowledge/knowledge/recipes.yaml` row when the capability should be found by product language (rationale names the skill: `Load @eristack/<pkg>#<skill>.`); cross-cutting facts go in **one** `knowledge/<topic>.md`, not per-package stubs (edit only `knowledge/`; the `docs/` copy is generated).
5. **`pnpm sync`** run and its output committed.
6. **Changeset** for user-facing behavior (§ Releases). Docs/CI-only changes need none.
7. **Exports** — every `package.json` export has a tsup entry; `pnpm check` verifies dist resolves. Unit tests import `../src/…`, never `@eristack/<pkg>/<subpath>` (Vitest re-bundles `dist/` chunks and flakes on CI).

Stale ai-knowledge after an API/docs change is unfinished work.

## Package design rules

Every `@eristack/*` package must be:

1. **Cheap to integrate** — an agent wires it from ≤3 files (skill + getting-started + optional adapter page). Export registries/validators/helpers apps would otherwise copy.
2. **Predictable** — framework-free core; adapters (`/drizzle`, `/express`, `/nest`, `/react`, `/client`) are thin mirrors. String-first domain values (money, decimals, QUPS fields) — no silent `Number()` or float literals; use `@eristack/money`.
3. **Reliable** — production persistence is Drizzle/DB. Memory stores are for unit tests only (`/testing` subpaths), never the default in docs, skills, or recipes; never on the root export.
4. **Sharply bounded** — apps own users, domain tables, migrations, product UX. Child resources (credentials, refresh tokens, sequences) hang off app-owned entities.

Docs depth: one canonical guide per cross-cutting topic, complete in place (types, defaults, routes, migrations, copy-paste examples). Per-package pages hold only package-unique deltas. Never write "see each package's doc".

Dependencies: a runtime `@eristack/*` import goes in `peerDependencies` (`^0.y.0`) **and** `devDependencies` (`workspace:*`) — never `dependencies: workspace:*`.

## Adding a package

Same branch, nothing deferred:

| Step | Where |
| --- | --- |
| Code, tests, `tsup.config.ts` via `tooling/config/tsup.mjs`, vitest via `tooling/config/vitest.mjs` | `packages/<layer>/<name>/` |
| Docs (`getting-started.md` with install → imports → minimal example → production path) + `_meta.json` | `docs/` |
| Skill(s) + `ticket.yaml` | `skills/`, package root |
| Root wiring: `workspace:@eristack/<name>` in `intent.skills` **and** `devDependencies` | root `package.json`, then `pnpm install` |
| Recipe; rows in `package-relationships.md` and `upgrading.md` | `packages/ai/ai-knowledge/knowledge/` |
| Site entry, home ecosystem tech, marketing copy if headline | `apps/web/src/lib/site.ts`, `ecosystem-content.ts`, `marketing-content.ts` |
| `pnpm sync`, changeset (`minor` for the first release `0.0.0 → 0.1.0`, `patch` after) | — |

### Adding a library table (schema-first)

For packages that ship Drizzle + Prisma adapters:

1. **Define** — add or extend `packages/groups/<pkg>/schema/<area>.schema.ts` with `defineTable` / `defineTableSet` (`@eristack/schema/db`).
2. **Configure** — `eristack-schema.config.ts` points at Drizzle `tables.generated.ts` and Prisma `*.{postgresql,sqlite}.prisma` outputs.
3. **Generate** — `pnpm exec eristack-schema generate --cwd packages/groups/<pkg>`; commit generated files; adapters thin-re-export (public names unchanged).
4. **Check** — `pnpm exec eristack-schema check --workspace --root .` (part of `pnpm check`); fix drift before merge.
5. **Parity** — when Postgres fragments change, `eristack-schema parity --url "$ERISTACK_PRISMA_TEST_PG_URL"` must stay green in CI.
6. **Hand-write** only injected columns (`moneyAmountColumn`, `qupsLineColumns`, …), app domain tables, or IR features the generator does not support — document why.

Guide: `packages/ai/ai-knowledge/knowledge/schema-first-tables.md`.

## Commits

Many small commits; each answers "what single thing changed?" Split by scope (package vs planning vs tooling). Generated output from one `pnpm sync` may ride with the change that caused it.

Subject line only: `<type>(<scope>): <message>` — e.g. `fix(entity-id): drizzle integration bug`, `chore(ci): fix double changeset`, `feat(tax): effective-dated rates`. Lowercase, plain, one line; no PR-style titles.

**Agents** may `git add` / `git commit` locally. Push, pull, merge, rebase, branch switches, reset, stash, tags, `git config`, and PR/issue operations are human-only unless explicitly asked. Never commit secrets (`.env`, tokens).

## Releases

[Changesets](https://github.com/changesets/changesets): feature PRs carry `.changeset/*.md`; merging to `main` opens/updates **"chore: version packages"**; merging that PR publishes to npm (release workflow runs only after CI passes on the same commit).

Green CI on `main` does not by itself mean packages were released — the **Release** workflow runs as a separate step after CI succeeds (GitHub Actions → **Release**). Maintainers can re-run it manually via **Run workflow**.

```text
feature/* ──PR──► main ──► Version Packages PR ──merge──► npm publish
```

- **One package per changeset file**; the body describes only that package.
- **`patch` on 0.x.** A `minor` on `0.1.x` becomes `0.2.0`, falls outside every `^0.1.0` peer range, and Changesets then major-bumps all peer dependents (`onlyUpdatePeerDependentsWhenOutOfRange`). `pnpm check` rejects it.
- **Intentional minor (peer cohort):** find every range that would exclude the new version (`rg '"@eristack/<name>":' packages --glob package.json`), bump those peer ranges and add a changeset per affected package in the same release train, then merge.
- Never edit `version` / `CHANGELOG.md` by hand or run `changeset version` on a feature branch. If you did, revert only version + changelog + lockfile; keep docs/skills/catalog.

**After a Version Packages merge**, a long-lived branch still holding consumed `.changeset/*.md` files must: merge `origin/main`, accept main's deletion of those files, keep main's versions/changelogs, run `pnpm sync` for `src/generated/*` conflicts, `pnpm install` if peers moved, then add new changesets only for commits after the release.

**npm setup (one-time, maintainers):** `NPM_TOKEN` repo secret with read/write on `@eristack` (or Trusted Publishing for `release.yml`). The ai-knowledge Agensi pack is attached to its GitHub release; uploading it stays a human step (`.cursor/skills/agensi-publish`).

## CI

| Trigger | Runs |
| --- | --- |
| PR → `main` | `pnpm check` (label `ci:full` → `pnpm check:all`) |
| Push → `main` | `pnpm check:all` |
| CI green on `main` | `release.yml`: build, export + publish-deps gate, changesets action |
| Release published | `check-skills.yml`: `intent stale` review PR |

Node 22. Turbo cache is restored across runs; `typecheck` ignores docs/skills/knowledge so docs-only edits hit cache.

## Reporting bugs and ideas

Open a **[GitHub issue](https://github.com/eristack/business-libs/issues)**. Generate the body with `@eristack/ai-ticket-generator` (`pnpm eristack-ticket bug` or `suggest` with `--github-only`) and run the printed `gh issue create` command — see [GitHub issues](./packages/ai/ai-ticket-generator/docs/github-issues.md). Fixing PRs should reference the issue (`Fixes #…`).
