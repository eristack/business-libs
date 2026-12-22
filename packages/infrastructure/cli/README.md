# @eristack/cli

CLI that generates an Eristack ERP from a declarative answers file. Bin: `eristack`. Commands in this version: `questions`, `plan`, `init`, `add`, `explain`, `doctor`. On a TTY, `init` without `--answers` asks the decision questions. `pnpm create eristack` runs the `create-eristack` shim, which delegates to `eristack init`.

This version offers Express or Nest with Drizzle or Prisma, an optional sibling ORM, Backseat-first, the documents, accounting, inventory (all eight costing methods), payments, messaging, and files modules, schema-per-tenant isolation, the Vercel tenant gateway, OAuth client sign-in, magic-link sign-in, partner API keys, ABAC beside RBAC, an optional React web app, and an optional Playwright QA preset on React. Accounting, inventory, payments, messaging, and files are Express + Drizzle and require documents. API-only remains the default. QA defaults to `none` and requires React. Other answers in the questions menu return `CONSTRAINT_VIOLATED` with reason `not offered in this CLI version`.

See [getting started](./docs/getting-started.md).

## `--link-workspace <repoRoot>` (CI / local only)

`eristack init --link-workspace <repoRoot>` rewrites every `@eristack/*` dependency in the generated `package.json` files to `link:<repoRoot>/packages/<group>/<pkg>`. Package directories are resolved by scanning `packages/*/*/package.json` for the package name.

This flag is for CI and local smoke tests against an unpublished workspace. Default `init` pins registry versions from `catalog.json`.
