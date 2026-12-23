---
title: Add
description: Run eristack add on a generated app to overlay an offered capability. Dry-run prints the diff. Edited files that a marker cannot absorb fail with ADD_CONFLICT.
---

# Add

`eristack add <capability> [--cwd dir] [--answers file] [--dry-run] [--json] [--no-install]` reads `eristack.json`, merges the capability into those answers, runs the same resolver as `plan` / `init`, and writes only the new layers.

```bash
node packages/infrastructure/cli/dist/cli.js add tenancy --cwd my-erp --json --no-install
node packages/infrastructure/cli/dist/cli.js add accounting --cwd my-erp --dry-run
node packages/infrastructure/cli/dist/cli.js add inventory --cwd my-erp --answers extra.json --json
```

`--answers` may supply follow-ups such as `costing` or `oauthProviders`. Foundation keys (`http`, `orm`, `frontend`, `buildOrder`, `deploy`, `archetype`) cannot change.

## Capabilities

Additive and offered in this version:

- `tenancy` (and `gateway` when tenancy and `deploy=vercel` are already on)
- sign-in extras: `oauth-client`, `magic-link`, `api-keys`
- `abac`
- modules: `accounting`, `inventory` (asks costing, default `fifo`), `payments`, `messaging`, `files`. They need a single-tenant app on Express with Drizzle as the only ORM
- `qa` when the app already has `frontend=react`

`qa` without a React frontend returns `CONSTRAINT_VIOLATED` with reason `QA preset requires a React frontend; API-only has no apps/web.` Foundations return `ADD_NOT_ADDITIVE`.

Adding a capability that is already in `eristack.json` is a no-op.

## Safety

The planner computes every write in memory. A file a new layer must replace is writable when its ownership hash still matches. A file a new layer only patches is writable when the marker is still present, even if the rest of the file was edited. Otherwise `add` returns `ADD_CONFLICT` listing those files and writes nothing.

`--dry-run` prints the file list and a unified diff. `--json` uses the same error envelope as the other commands (`ADD_NOT_ADDITIVE`, `ADD_CONFLICT`, `CONSTRAINT_VIOLATED`, `ANSWERS_INVALID`).

After a successful add, run `pnpm install` (unless `--no-install`), then `eristack doctor --json`.

`add` gives the same code as choosing the capability at `init`. When a new layer ships its own version of a file, the patches of the layers you already have are applied to that version again. Example: `add tenancy` replaces `apps/api/src/app.ts`, and the API key routes and ABAC checks stay in it.
