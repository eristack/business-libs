# Phase 4 delegation spec: lifecycle

Phase 4 of [`overview.md`](./overview.md): keep an app on the standard after day one.

## Run 19: `explain` and `doctor`

- `eristack explain <id> [--json]`: prints a decision option, a standard, a layer or an error code (`CONSTRAINT_VIOLATED`, ...) from the YAML data: the rule, why, packages, the `intent load` skill ids. Unknown id -> `EXPLAIN_UNKNOWN` with close matches.
- `eristack doctor [--cwd dir] [--json] [--fix-hints]`: static checks on a generated (or hand-edited) app, one check per `doctorCheck` in `erp-standards.yaml` that can be done statically. Output: findings with `standardId`, `severity`, `file`, `line`, `message`, and `skill` to load. Exit code non-zero on errors. Never writes files.
- Minimum checks: float money (Number()/parseFloat on amount/price/total/quantity fields, numeric literals in money keys), memory store imports in non-test code, `createMemory*` on production paths, missing uuid v7 / wrong id column type (app-supplied ids text; generated uuid v7), hand-edited generated files (ownership hash mismatch, informational), `eristack.json` answers that no longer match the files present, POST routes without Idempotency-Key handling, PATCH without expectedVersion, 409 envelope bypass (res.status(409) with a different shape), missing standard packages in package.json, pinned `@eristack/*` ranges outside the catalog, `.env` secrets committed.
- Broken fixtures (tests/fixtures/doctor/*): each check has a deliberately broken tiny app that MUST be caught, and a clean generated app (from `init`) that MUST report zero errors. A check that cannot be caught by a fixture is removed.

## Run 20: `add`

- `eristack add <capability> [--answers file] [--dry-run] [--json]` on an existing generated app: re-resolves `eristack.json` answers plus the new capability, renders only the new layers, applies marker patches (deps, scripts, env, boot hooks), updates `eristack.json`. Capabilities: every option already `offered` and additive (tenancy, gateway, sign-in extras, ABAC, modules, QA preset).
- Safety: refuse when a file the new layer must patch has been edited away from its generated hash and has no marker (`ADD_CONFLICT` listing files); `--dry-run` shows the diff; never touches files outside the layer's declared set.
- Foundations (http, orm) are not additive: `ADD_NOT_ADDITIVE`.
- Proof: matrix cell family `add-*`: generate minimal app, `add tenancy`, run the tenancy http flow; `add accounting`, run its flow; `add` then `doctor` reports zero errors.

## Run 21: QA preset as a layer

Layer `qa` (`@eristack/qa`): playwright config, loginSetup, crawl spec, CI workflow `qa.yml`; matrix cell runs it against the generated web app. Option `qa` follow-up in decisions.
