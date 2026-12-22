# Phase 1 delegation spec — walking skeleton

Phase 1 of [`overview.md`](./overview.md): engine (`questions` / `plan` / `init`), base layer, Express + Drizzle/Postgres, document ERP. Done when a generated app installs, typechecks, boots, logs in, and creates a multi-currency document with numbered lines, and CI proves it.

This file is a draft for the owner. No package code is written in phase 0.

## Shared rules for every run

- Package path: `packages/infrastructure/cli` (planned name in overview.md, bin `eristack`). Mirror `packages/infrastructure/local-monorepo-versioning` for `package.json`, tsup, vitest, ticket.yaml.
- `# ASSUMPTION:` the planned CLI package and its skills do not exist in this repo yet. Commands below use `--filter ./packages/infrastructure/cli`. Do not treat planned skill ids as loadable until phase 5.
- Generate the glue, not the library. Templates import existing `@eristack/*` exports.
- Answers come from [`decisions.yaml`](./decisions.yaml). Standards come from [`erp-standards.yaml`](./erp-standards.yaml). Do not invent ids.
- Phase 1 offers **only** these answers: `http=express`, `orm=drizzle`, `sibling=none`, `tenancy=single`, `gateway=none`, `frontend=api-only`, `buildOrder=backend-first`, `modules=[documents]`, `signIn=[]`, `authorization=rbac`, `deploy=vercel|node`. Any other combination returns `CONSTRAINT_VIOLATED` with reason `not offered in this CLI version` until phase 2/3.
- `# ASSUMPTION:` Phase 1 ships API-only. React (`frontend=react`) is phase 2 in overview.md. The walking-skeleton proof is HTTP: login + create document, not a browser UI.
- `# ASSUMPTION:` `@eristack/*` versions are pinned from the CLI build (open question 6, recommended). Third-party versions live in one catalog file inside the CLI package.
- `# ASSUMPTION:` Always a pnpm monorepo (open question 3). API-only omits `apps/web` and keeps `apps/api`, `packages/contracts`, `packages/domain`, `packages/db`.
- No AST rewriting. Layers copy files, then apply deterministic marker patches.
- Generated files carry a header with layer id and content hash.
- Errors use the overview envelope: `ANSWERS_INVALID`, `CONSTRAINT_VIOLATED`, `DIR_NOT_EMPTY`, `EXPLAIN_UNKNOWN`.
- CLI skills and the planned `new-erp-app` recipe ship in phase 5, not phase 1. Phase 1 docs are package-local only.

Load before coding a run:

```bash
pnpm exec intent load @eristack/ai-knowledge#architecture-recommend
pnpm exec intent load @eristack/ai-knowledge#stack-defaults
pnpm exec intent load @eristack/ai-knowledge#app-wiring
pnpm exec intent load @eristack/ai-knowledge#document-lines-erp
pnpm exec intent load @eristack/ai-knowledge#package-relationships
```

---

## Run 1 — engine

**Owner of this run:** Grok. Reviewer keeps resolver rules and error codes.

### Files

```text
packages/infrastructure/cli/package.json
packages/infrastructure/cli/tsup.config.ts
packages/infrastructure/cli/tsconfig.json
packages/infrastructure/cli/tsconfig.build.json
packages/infrastructure/cli/vitest.config.ts
packages/infrastructure/cli/ticket.yaml
packages/infrastructure/cli/src/index.ts
packages/infrastructure/cli/src/cli.ts
packages/infrastructure/cli/src/core/errors.ts
packages/infrastructure/cli/src/core/blueprint.ts
packages/infrastructure/cli/src/core/answers.ts
packages/infrastructure/cli/src/core/questions.ts
packages/infrastructure/cli/src/core/resolve.ts
packages/infrastructure/cli/src/core/compose.ts
packages/infrastructure/cli/src/core/markers.ts
packages/infrastructure/cli/src/core/hash.ts
packages/infrastructure/cli/src/node/fs.ts
packages/infrastructure/cli/src/node/init.ts
packages/infrastructure/cli/standards/erp-standards.yaml   # copy of the agreed phase 0 file
packages/infrastructure/cli/standards/decisions.yaml      # copy of the agreed phase 0 file
packages/infrastructure/cli/tests/questions.test.ts
packages/infrastructure/cli/tests/resolve.test.ts
packages/infrastructure/cli/tests/compose.test.ts
packages/infrastructure/cli/tests/cli-json.test.ts
```

### Behaviour

- `eristack questions --kind erp --json` prints the decisions schema (id, question, options, default, requires, conflicts, triggers) plus follow-ups.
- `eristack plan --answers a.json --json` resolves layers, packages, standards, warnings. Writes nothing.
- `eristack init [dir] --answers a.json --yes --json` writes the tree. Same answers, same bytes.
- Resolver is a pure function. Constraints live as data from `decisions.yaml`, not `if` chains in the CLI entry.
- Composer applies layers in a fixed order: files first, then marker patches (`// @eristack:middleware`, deps, scripts, env).
- `--no-install` and `--no-git` skip those steps. Non-TTY without `--answers` or `--preset` exits `ANSWERS_INVALID`.

### Acceptance

```bash
pnpm --filter ./packages/infrastructure/cli test
pnpm --filter ./packages/infrastructure/cli typecheck
node packages/infrastructure/cli/dist/cli.js questions --kind erp --json
```

Resolver tests must include the four `examples` in `decisions.yaml`, including the conflicting set expecting `CONSTRAINT_VIOLATED`.

### Traps

- Do not read `packages/ai/ai-knowledge/src/generated/*` or `archive/`.
- Do not hard-code the 13 questions in TypeScript; load YAML.
- Do not treat phase 2 options as success. Reject them until those layers exist.
- `--json` stdout is JSON only. Logs go to stderr.
- `init` into a non-empty dir is `DIR_NOT_EMPTY`.
- Hash headers must be stable (sorted keys, `\n` newlines) or golden tests flake.

---

## Run 2 — templates base

**Depends on:** run 1 composer (can stub compose with a fixture tree if run 1 is not merged yet; prefer sequential).

### Files

```text
packages/infrastructure/cli/templates/base/layer.json
packages/infrastructure/cli/templates/base/package.json
packages/infrastructure/cli/templates/base/pnpm-workspace.yaml
packages/infrastructure/cli/templates/base/turbo.json
packages/infrastructure/cli/templates/base/AGENTS.md
packages/infrastructure/cli/templates/base/eristack.json
packages/infrastructure/cli/templates/base/.github/workflows/ci.yml
packages/infrastructure/cli/templates/base/apps/api/package.json
packages/infrastructure/cli/templates/base/packages/contracts/package.json
packages/infrastructure/cli/templates/base/packages/contracts/src/index.ts
packages/infrastructure/cli/templates/base/packages/domain/package.json
packages/infrastructure/cli/templates/base/packages/domain/src/index.ts
packages/infrastructure/cli/templates/base/packages/db/package.json
packages/infrastructure/cli/templates/base/packages/db/schema/.gitkeep
packages/infrastructure/cli/templates/base/locales/en.json
packages/infrastructure/cli/templates/base/locales/id.json
packages/infrastructure/cli/templates/module-documents/layer.json
packages/infrastructure/cli/templates/module-documents/packages/domain/src/documents.ts
packages/infrastructure/cli/catalog.json
packages/infrastructure/cli/tests/golden-base.test.ts
```

`layer.json` shape is the overview example: `id`, `requires`, `conflicts`, `deps`, `scripts`, `env`, `patches`.

Base always installs the mandatory standards packages that do not depend on HTTP/ORM adapters: money, currency-pair, rounding-policy, timestamp, fiscal-calendar, business-calendar, entity-id, schema, qups, tax, doc-number, doc-transitions, pbac, jwt-auth, rbac, idempotency, outbox, data-grid, epoch, address, phone, email-address, contact, iso-3166, uom, logger, health, rate-limit.

`module-documents` adds the document aggregate: header + QUPS lines, `version` / `expectedVersion`, doc-number `next` inside the insert transaction, pbac transitions.

`AGENTS.md` lists the exact `pnpm exec intent load …` commands for installed skills.

Locales `en` and `id` ship with matching keys (standard `i18n-and-testing`).

### Acceptance

```bash
pnpm --filter ./packages/infrastructure/cli test
# golden: file list for answers examples.minimal-api-express-drizzle after base+documents only
```

The generated `packages/domain` must call `calculateLine` and `Money.of` with strings. A unit test in the template (copied into the app) proves `"19.99"` survives a line calc.

### Traps

- Do not put Express, Drizzle, or `openDrizzle` in `base`. Those belong to run 3 layers.
- Do not generate `apps/web` in phase 1.
- Do not copy `@eristack/*` source into the template. Import the packages.
- Money and QUPS fields stay strings. No `19.99` numeric literals.
- App-supplied ids are `text`; generated PKs are uuid v7 (`entityIdColumn` once the ORM layer lands).
- `eristack.json` is committed and is the single record of answers.

---

## Run 3 — Express + Drizzle layer

**Depends on:** runs 1–2.

### Files

```text
packages/infrastructure/cli/templates/http-express/layer.json
packages/infrastructure/cli/templates/http-express/apps/api/src/main.ts
packages/infrastructure/cli/templates/http-express/apps/api/src/app.ts
packages/infrastructure/cli/templates/http-express/apps/api/src/errors.ts
packages/infrastructure/cli/templates/orm-drizzle/layer.json
packages/infrastructure/cli/templates/orm-drizzle/packages/db/src/client.ts
packages/infrastructure/cli/templates/orm-drizzle/packages/db/src/schema.ts
packages/infrastructure/cli/templates/orm-drizzle/packages/db/drizzle.config.ts
packages/infrastructure/cli/templates/orm-drizzle/packages/db/schema/app.schema.ts
packages/infrastructure/cli/templates/deploy-vercel/layer.json
packages/infrastructure/cli/templates/deploy-vercel/apps/api/api/index.ts
packages/infrastructure/cli/templates/deploy-vercel/apps/api/vercel.json
packages/infrastructure/cli/templates/deploy-node/layer.json
packages/infrastructure/cli/tests/golden-express-drizzle.test.ts
packages/infrastructure/cli/tests/generated-app.smoke.test.ts
```

Wire exactly as `knowledge/app-wiring.md`:

1. `openDrizzle` once (`@eristack/drizzle`). Dialect `pgsql` in production, `sqlite` in tests. Helpers from `@eristack/drizzle/kit-helpers`.
2. Package table factories in the app schema (`createCredentialsTable`, `createRefreshTokenTable`, `createIdempotencyTables`, doc-number, rbac, epoch, outbox).
3. `db` → Drizzle stores → cores → Express routers.
4. App owns `users`. Credentials are a child (`subject = users.id`).
5. `createJwtAuthRouter` at `/auth`. `GET /health` via `@eristack/runtime/health`.
6. Document create: `Idempotency-Key` + `wrapIdempotentHandler` + domain UNIQUE. Amounts as Money JSON strings. Number from `@eristack/business/doc-number`.
7. PATCH uses `expectedVersion`; mapper returns the http-errors envelope (`CONFLICT_VERSION`, `POLICY_DENIED`, `BUSINESS_POLICY_DENIED`, `STALE_EPOCH`).
8. List uses `executeDrizzleList` with `type: "money"` / `"decimal"` on amount fields.
9. Vercel layer uses `createVercelExpressHandler` from `@eristack/runtime/vercel-adapters`. No memory stores.

Load these skills in the generated `AGENTS.md` (real ids):

- `@eristack/ai-knowledge#app-wiring`
- `@eristack/drizzle#drizzle-core`
- `@eristack/access#jwt-auth-adapters`
- `@eristack/access#rbac-adapters`
- `@eristack/business#doc-number-adapters`
- `@eristack/business#qups-line`
- `@eristack/runtime#data-grid-adapters`
- `@eristack/runtime#idempotency-adapters`
- `@eristack/runtime#health-core`
- `@eristack/runtime#logger-core`
- `@eristack/ai-knowledge#http-errors`
- `@eristack/ai-knowledge#optimistic-document-version`

### Acceptance

```bash
pnpm --filter ./packages/infrastructure/cli test
# from a temp dir, with workspace packages linked (no registry publish):
eristack init /tmp/erp-skel --answers planning/wip/cli/answers-minimal.json --yes --no-git
# then in the generated app:
pnpm install
pnpm exec eristack-schema check
pnpm typecheck
pnpm test
# boot API against Postgres, then:
# POST /auth/login → 200
# POST /documents with Idempotency-Key, two currencies on lines → numbered document
# GET /health → 200
```

`# ASSUMPTION:` local smoke may use `APP_DB_DIALECT=sqlite` for unit tests; the CI boot in run 4 uses Postgres.

### Traps

- Dialect string is `"pgsql"`, not `"pg"`.
- Never ship `createMemory*Store` on the production path.
- `next()` for doc-number never runs as its own HTTP allocate-then-insert without a transaction.
- JWT secrets come from env; no fallback secret.
- Do not import `packages/db` from a future `apps/web`. Keep the layering lint even in API-only.
- Marker patches must be idempotent if compose is re-run on a dry tree.

---

## Run 4 — CI matrix

**Depends on:** runs 1–3 producing a bootable app.

### Files

```text
packages/infrastructure/cli/scripts/matrix.mjs
packages/infrastructure/cli/tests/matrix.answers.json
.github/workflows/cli-matrix.yml
```

`# ASSUMPTION:` editing `.github/workflows/cli-matrix.yml` is allowed in phase 1 even though phase 0 forbade editing existing files. This spec does not create that workflow.

Phase 1 matrix (small, covering what is offered):

| id | answers |
| --- | --- |
| `p1-express-drizzle-node` | minimal API-only, `deploy=node` |
| `p1-express-drizzle-vercel` | same with `deploy=vercel` |
| `p1-document-defaults` | `archetype=document-erp` plus phase 1 locked answers |

Each cell: generate into a temp dir → link workspace `@eristack/*` → `pnpm install` → schema check → typecheck → test → boot API against Postgres → `GET /health` → login → create multi-currency numbered document.

Nightly can wait until phase 2. Pairwise covering of ~20 combinations is phase 2+, when Nest/Prisma/tenancy/React exist.

### Acceptance

```bash
pnpm --filter ./packages/infrastructure/cli test
node packages/infrastructure/cli/scripts/matrix.mjs --set phase1
```

CI job uses the same Postgres service pattern as `.github/workflows/ci.yml`.

### Traps

- Linking must use the workspace, not `npm publish`.
- Do not mark a combination offered if the cell is red. Overview principle 6.
- Generated `pnpm install` inside the temp app needs a lockfile strategy: either generate a lockfile in the cell or install with a documented flag. Pick one and keep it deterministic.
- SQLite tests in the generated app are not a substitute for the Postgres boot.
- Do not run `pnpm install` at the business-libs root as part of this run unless the owner asked; the matrix script installs inside the temp app.

---

## Run 5 — docs

**Depends on:** runs 1–4 so commands and flags match reality.

### Files

```text
packages/infrastructure/cli/README.md
packages/infrastructure/cli/docs/_meta.json
packages/infrastructure/cli/docs/index.md
packages/infrastructure/cli/docs/getting-started.md
packages/infrastructure/cli/docs/blueprint.md
packages/infrastructure/cli/docs/standards.md
packages/infrastructure/cli/CHANGELOG.md
packages/infrastructure/cli/LICENSE
```

- `getting-started.md`: `questions` → `plan` → `init` → boot. Agent loop from overview.md examples. Phase 1 option limits stated plainly.
- `blueprint.md`: `eristack.json` fields, layer order, ownership hashes.
- `standards.md`: rendered from `erp-standards.yaml` (id, rule, packages, skills, doctorCheck). Note the id rule (`text` vs uuid v7).
- Frontmatter `title:` + `description:` on every docs page (CONTRIBUTING definition of done).
- No intent skills and no `recipes.yaml` row in this run (phase 5). No `pnpm sync` requirement until those land, unless the package is added to the public site table — then sync in the same branch.

### Acceptance

```bash
pnpm --filter ./packages/infrastructure/cli typecheck
pnpm check --repo
```

Docs must name only real packages and skills (same list as the YAML drafts). Commands in getting-started must match `src/cli.ts` flags: `--json`, `--yes`, `--dry-run`, `--cwd`, `--no-install`, `--no-git`, `--answers`, `--preset`.

### Traps

- Do not document `add`, `doctor`, or `explain` as shipped. Phase 4.
- Do not document Nest, Prisma, tenancy, or React as available in this CLI version.
- Do not copy overview.md prose that still says those options work in v1 without the phase qualifier.
- Package docs are the source of truth; keep them in `packages/infrastructure/cli/docs/`.

---

## Out of phase 1

Nest, Prisma, sibling ORM, tenancy, Vercel gateway, React, Backseat-first, sign-in extras, ABAC, accounting, inventory, payments, messaging, files, QA, `add`, `doctor`, `explain`, interactive prompts, `create-eristack` shim, npm publish.

## Suggested order

1 → 2 → 3 → 4 → 5. Run 2 can start after the composer API in run 1 is frozen. Run 5 last.
