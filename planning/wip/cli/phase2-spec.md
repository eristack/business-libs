# Phase 2 delegation spec: choices

Phase 2 of [`overview.md`](./overview.md). Lifts the phase 1 limits one option at a time. **Rule (principle 6):** an option becomes "offered" only when its CI matrix cell is green (generate, link, install, schema check, typecheck, test, boot on Postgres, health, login, create a multi-currency numbered document, replay, 409).

## Shared rules (every run)

- Package: `packages/infrastructure/cli`. Layers live in `templates/<layer>/` with `layer.json`. Reuse `tests/support/http-flow.ts` and `scripts/matrix.mjs`.
- Every `@eristack/*` import in a template is verified against the built dist of this repo. Missing export => report, do not invent.
- Ids: app-supplied `text`; generated PKs uuid v7. Money and decimals are strings.
- No git writes; Claude verifies each run (tsc, vitest, build, the new matrix cell) and commits.

## Run 6: data-driven "offered" (prerequisite)

`src/core/resolve.ts` hard-codes `PHASE1_OFFERED`. Move it into `standards/decisions.yaml` as `offered: true|false` per option (default false), so lifting a limit is a data change plus a matrix cell, and `questions --json` can show `offered`. Resolver rejects `offered: false` values with `CONSTRAINT_VIOLATED` "not offered in this CLI version". Update tests. No behaviour change for phase 1 answers.

## Run 7: Nest

Layer `http-nest` (+ `deploy` variants). Nest `registerAsync` modules per the repo skills (`@eristack/access#rbac-adapters`, `jwt-auth-adapters`, idempotency, health). Explicit `@Inject(...)` on every constructor param (tsup/vitest decorator-metadata trap). Matrix cells `p2-nest-drizzle-node`, `p2-nest-drizzle-vercel`. Accept: both green on Postgres.

## Run 8: Prisma and siblings

Layers `orm-prisma`, `orm-drizzle-sibling`, `orm-prisma-sibling` via `@eristack/prisma` `openPrisma` and the provider-aware schema fragments (`eristack-prisma schema sync`). Matrix cells for Express+Prisma, Nest+Prisma, Express+Drizzle with Prisma sibling (both ORMs on one database). Never run `prisma migrate reset` or `db push --accept-data-loss`; use `prisma migrate diff --from-empty --to-schema ... --script`.

## Run 9: Tenancy and the Vercel gateway

Layers `tenancy` and `gateway-vercel` from `@eristack/runtime/tenancy` (skills `tenancy-core`, `tenancy-adapters`): registry table, resolver (host or signed header), ambient tenant, per-tenant migration, provisioning route guarded by operator auth, middleware mounted before the request logger. Matrix cells: `p2-tenancy-express-drizzle` (two tenants, data isolated: a document in `acme` is invisible in `beta`; JWT of one tenant rejected on the other) and `p2-gateway-vercel`.

## Run 10: React frontend

Layer `frontend-react`: `apps/web` Vite + React Router or TanStack Router, `@eristack/ui` design system, list shell + data-grid, document page with line grid (QUPS), multitab, policy gates, authorized fetch with 401 refresh, locale decimal inputs (en + id). API-only stays the default. Matrix cell boots the API and the built web app and runs the QA preset (`@eristack/qa`) crawl in CI: login, crawl, create a document in the browser.

## Run 11: Backseat-first build order

`buildOrder=backseat-first`: the web app starts on `@eristack/backseat` with seeds and flips to the real API by one config switch (`#backseat-then-backend`). Cell: browser flow passes on Backseat, then the same flow on the API.

## Run 12: sign-in extras and ABAC

`signIn`: OAuth client (`@eristack/access/oauth`), magic link (`@eristack/messaging/comms`), API keys for partners (`@eristack/access/api-key`). `authorization`: adds `@eristack/access/abac` policies beside RBAC. One cell per option on Express+Drizzle.

## Run 13: pairwise matrix and nightly

`scripts/matrix.mjs --set pairwise` generates ~20 covering combinations of the offered options; PRs run the phase set, nightly runs pairwise. Failing cell => remove the option from `offered` until fixed.

## Order

6 -> 7 -> 8 -> 9 -> 10 -> 11 -> 12 -> 13. Runs 7, 8 and 9 touch different layers and can run in parallel worktrees after run 6 lands; merge order is resolver/decisions edits last (conflict-prone files: `decisions.yaml`, `matrix.answers.json`).
