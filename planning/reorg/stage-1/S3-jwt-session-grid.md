# S3: jwt-auth additive session-grid (execution, Step 3)

**Read first:** `../README.md`, `../../../CONTRIBUTING.md`, `../../../AGENTS.md`, `../stage-0/out-W10-jwt-auth.md`, `../migration-plan.md` Step 3. Run `pnpm dlx @tanstack/intent@latest load @eristack/jwt-auth#jwt-auth-core` and `...#jwt-auth-adapters` as AGENTS.md says before editing the package.

**You MAY edit only:** `packages/service/jwt-auth/**` (src, tests, docs, skills, package.json, tsup.config.ts, README), `.changeset/jwt-auth-session-grid.md` (new), `planning/reorg/mapping.yaml` (add 1 row), `tooling/checks/peers-baseline.json` (only if the check requires; use `--write-baseline` and report the diff), `planning/reorg/stage-1/out-S3.md`. Recipes: if `packages/ai/ai-knowledge` has a recipes.yaml row for jwt-auth listing subpaths, update that single row (do not read `src/generated/*`). **Never:** `pnpm install`, `git commit/push/merge/reset`, publish. Problems -> `## Blockers` in out-S3.md.

## Required behaviour (non-breaking, additive)
1. `src/core/types.ts`: add to `JwtAuth`: `listActiveSessions(subject: string): Promise<AuthSession[]>` (JSDoc: no data-grid dependency; unfiltered, newest first as the store returns). Keep `listSessions` and add `@deprecated Use listActiveSessions plus @eristack/jwt-auth/session-grid. Removed with the group migration.`
2. `src/core/create-jwt-auth.ts`: implement `listActiveSessions` (same subject check -> `ConfigurationError("subject is required")`, same record->AuthSession mapping as today). Refactor `listSessions` to call it, then apply the grid exactly as today. Behaviour of `listSessions` must be byte-for-byte identical. Add `listActiveSessions` to the returned object.
3. New `src/session-grid/index.ts` exporting: `sessionDataGridSchema` (re-export from `../core/session-grid.js`) and `listSessionsGrid(jwtAuth: Pick<JwtAuth,"listActiveSessions">, subject: string, query?: DataGridQueryInput): Promise<DataGridResult<AuthSession>>` which calls `listActiveSessions` then `createDataGrid(sessionDataGridSchema).applyInMemory(sessions, query)`. This file is the ONLY new file importing `@eristack/data-grid`.
4. Entry wiring: `package.json` `exports["./session-grid"]` (copy the exact shape of `./zod`: types + import/require conditions to `dist/session-grid/index.*`), `tsup.config.ts` entry `src/session-grid/index.ts`, `typesVersions` if the package uses it for other subpaths.
5. `@deprecated` JSDoc on `listSessions` in `src/client/create-client.ts` (type and impl) and `useAuthSessions` in `src/react/hooks.ts`: "Moves to @eristack/jwt-auth/session-grid with the group migration." No behaviour change.
6. Tests (vitest, follow `tests/core.test.ts` style): (a) `listActiveSessions` returns only active sessions for the subject, empty array when none, throws on empty subject; (b) `listSessions` still returns the same result as before for a filter+sort query; (c) `tests/session-grid.test.ts`: `listSessionsGrid` equals `listSessions` for the same query; (d) importing the package root in `tests/import.test.ts` style still works (update that file only if it enumerates subpaths).
7. Docs/skills: document the new subpath and the deprecation in the package docs (the adapters doc) and the skill `jwt-auth-adapters`; keep docs concise (agents read these). Then run `pnpm sync`.
8. `mapping.yaml`: add after the `@eristack/jwt-auth/rest`-style rows a new row: old `"@eristack/jwt-auth/session-grid"`, new `"@eristack/access/jwt-auth/session-grid"`, status `port`, `tiga_used: null`. Update the count comment if any.
9. Changeset `.changeset/jwt-auth-session-grid.md`: `"@eristack/jwt-auth": patch`, one line.

## Verification (paste results)
- `pnpm --filter @eristack/jwt-auth build typecheck test` (or the repo's equivalent turbo filter).
- `pnpm check` tail. Peer lint: if it reports a new violation caused by your change, fix the cause; only regenerate the baseline if the violation is unavoidable, and explain.
- `git status --short`, `git diff --stat`.

## Acceptance
All pre-existing jwt-auth tests pass unmodified (except the allowed `import.test.ts` update). `rg "@eristack/data-grid" packages/service/jwt-auth/src` shows ONLY the old six files plus `src/session-grid/index.ts`. `pnpm check` exit 0.
