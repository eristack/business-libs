---
name: cli-add
description: >
  Add an offered capability to an existing Eristack app with eristack add. Use after init when the
  user asks for tenancy, a sign-in extra, ABAC, accounting, inventory, payments, messaging, files, or the QA preset. Foundations
  (http, orm, frontend, buildOrder) return ADD_NOT_ADDITIVE.
metadata:
  author: eristack
  version: "0.1"
  type: core
  library: "@eristack/cli"
sources:
  - packages/infrastructure/cli/docs/add.md
  - packages/infrastructure/cli/docs/getting-started.md
  - packages/infrastructure/cli/docs/doctor.md
---

# @eristack/cli: add a capability

Run this on a generated app that already has `eristack.json`. Do not re-init.

```bash
pnpm dlx @eristack/cli add tenancy --cwd my-erp --dry-run --json
pnpm dlx @eristack/cli add tenancy --cwd my-erp --json
pnpm dlx @eristack/cli doctor --cwd my-erp --json
```

`--answers` supplies follow-ups (`costing`, `oauthProviders`, `gateway`). `--dry-run` prints the file list and unified diff. Adding a capability that is already present is a no-op.

Offered additive capabilities: `tenancy`, `gateway` (needs tenancy and `deploy=vercel`), `oauth-client`, `magic-link`, `api-keys`, `abac`, `accounting`, `inventory`, `payments`, `messaging`, `files`, and `qa` (needs `frontend=react`). The five modules after `documents` need a single-tenant Express + Drizzle app, so `add tenancy` on an app that has one of them returns `CONSTRAINT_VIOLATED`. `qa` on an API-only app returns `CONSTRAINT_VIOLATED` with "QA preset requires a React frontend; API-only has no apps/web."

`ADD_NOT_ADDITIVE`: http, orm, frontend, buildOrder, deploy, archetype. `ADD_CONFLICT`: a file the new layer must change was edited and has no marker that can absorb the patch. Nothing is written. Restore the generated file or re-apply the edit after add.

Money stays strings. After add, install, typecheck, test, and run doctor until it reports zero errors.
