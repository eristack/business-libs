---
status: draft
topic: cli
promotes-to:
  - packages/infrastructure/cli/docs/getting-started.md
  - packages/infrastructure/cli/docs/blueprint.md
  - packages/infrastructure/cli/docs/standards.md
skills:
  - "@eristack/cli#cli-init"
  - "@eristack/cli#cli-add"
  - "@eristack/cli#cli-doctor"
recipes:
  - new-erp-app
---

# @eristack/cli: start and keep an Eristack ERP

## Problem

Starting an Eristack product today means an agent (or a person) loading about twenty skills and
re-deriving the same composition root: Express or Nest, Drizzle, money, doc-numbers, auth, RBAC,
idempotency, tenancy, layout. The knowledge pack already says *what* the standard answer is
(`architecture.md`, `stack-defaults.md`, `app-wiring.md`, `document-lines-erp.md`), but nothing
**produces** it. Each new app drifts a little: a float slips into money, a memory store ships to
Vercel, a table loses its UUID v7 id. We want one command that creates the standard app, asks only
the questions that are real choices, and can later check that the app still meets the standard.

## Principles

1. **Standards are not questions.** What every ERP must have is decided once, written down once,
   and applied without asking. Questions exist only for real trade-offs.
2. **The blueprint is the product, the prompts are a UI.** Answers become a small declarative
   file (`eristack.json`). A pure function turns blueprint → files. Humans answer prompts, agents
   pass JSON; both reach the same function, so results are identical and testable.
3. **Agent first, human friendly.** Every command works without a TTY, has `--json` output with
   stable error codes, and can explain itself. The interactive prompt is a thin layer on top.
4. **Generate the glue, not the library.** Generated code imports what `@eristack/*` already
   exports (the "don't make consumers reinvent" rule). Anything the library could export instead is
   a library bug, not a template.
5. **Additive after day one.** Foundations (HTTP framework, primary ORM) are chosen once.
   Capabilities (tenancy, OAuth, inventory, payments, QA) can be added later with `eristack add`.
6. **Prove every combination.** A combination we cannot generate, install, typecheck and boot in
   CI is a combination we do not offer.

## Scope

**In (v1):** one software kind, `erp`; commands `init`, `questions`, `plan`, `add`, `doctor`,
`explain`; a standards manifest; layered templates; the ERP decision set below; skills, recipe and
docs; a CI matrix.

**Not in v1:** other software kinds (the engine is built for them, we ship none), `upgrade` that
re-renders old apps (designed for, built after `doctor` is trusted), MCP server, hosted UI,
Vue/Svelte, MySQL, non-Vercel deploy recipes beyond "any Node host".

## Surface

One package, `@eristack/cli`, bin `eristack`, plus a tiny `create-eristack` shim so
`pnpm create eristack` works. (All four names are free on npm today.) Lives at
`packages/infrastructure/cli`, next to `backseat` and `local-monorepo-versioning`.

| Command | Does |
| --- | --- |
| `eristack init [dir]` | Create a project. Interactive when a TTY is attached; otherwise needs `--answers` or `--preset`. |
| `eristack questions --kind erp --json` | Print the decision schema: every question, its options, default, what it changes, and its constraints. This is the agent's menu. |
| `eristack plan --answers a.json` | Dry run: file tree, packages and versions, the mandatory standards, warnings. Writes nothing. |
| `eristack add <capability>` | Add a capability to an existing project (tenancy, oauth, inventory, qa, …). |
| `eristack doctor` | Check the project against the standards manifest and its own blueprint. Exit code 1 on violations. |
| `eristack explain <standard-or-decision>` | Why it exists, which packages, which skill to load. |

Global flags: `--json`, `--yes` (accept defaults for anything unanswered), `--dry-run`,
`--cwd`, `--no-install`, `--no-git`. Errors use the repo's code style (`EXPLAIN_UNKNOWN`,
`ANSWERS_INVALID`, `CONSTRAINT_VIOLATED`, `DIR_NOT_EMPTY`, …) with the same envelope in `--json`.

## The standards (mandatory, never asked)

Source of truth: **`packages/ai/ai-knowledge/knowledge/erp-standards.yaml`**, a versioned list the
CLI reads and `doctor` enforces. Each entry has an id, a one-line rule, the packages it brings, the
skill that explains it, and the check `doctor` runs. This is a **proposal for you to edit**; the
point is that the list lives in one file, not in people's heads.

| Standard | What it means | Packages |
| --- | --- | --- |
| Multi-currency money | Every amount is a string with a currency; no JS number math; FX pairs and rounding policy per currency | `primitives/money`, `currency-pair`, `business/rounding-policy` |
| Time model | Instant and wall timestamps; fiscal periods and business days | `primitives/timestamp`, `fiscal-calendar`, `business-calendar` |
| UUID v7 ids | App-generated sortable ids, never serial/identity | `primitives/entity-id` |
| Schema-first tables | Library and app tables generated from definitions; drift fails the build | `schema` |
| Document numbering | Per-branch, per-year sequences, atomic in the DB | `business/doc-number` |
| Document lines | Qty/price/discount/tax maths in one place | `business/qups`, `business/tax` |
| Document lifecycle | Status transitions are rules, not `if` statements | `business/doc-transitions`, `access/pbac` |
| Optimistic locking | `version` + `expectedVersion`, 409 `CONFLICT_VERSION` | knowledge `optimistic-document-version` |
| One error envelope | `CONFLICT_VERSION`, `POLICY_DENIED`, `BUSINESS_POLICY_DENIED`, `STALE_EPOCH` | knowledge `http-errors` |
| Auth and roles | jwt-auth with refresh rotation; credentials are a child of app users; RBAC | `access/jwt-auth`, `access/rbac` |
| Idempotent writes | Idempotency-Key on mutating routes; outbox for side effects | `runtime/idempotency`, `runtime/outbox` |
| List and cache correctness | Server-side filter/sort/page on decimals; epoch cache versions | `runtime/data-grid`, `runtime/epoch` |
| Party data | Normalised addresses, phones, emails, countries, units of measure | `primitives/address`, `phone`, `email-address`, `contact`, `iso-3166`, `uom` |
| Operations | Structured logs, health/readiness, rate limiting at the edge | `runtime/logger`, `health`, `rate-limit` |
| Layering | Presentation → business → persistence; typed contracts at the boundary; enforced by lint | generated config |
| Durable by default | Postgres in production, SQLite only in tests; memory stores only in tests | `drizzle` / `prisma` |
| i18n and testing | English plus Indonesian message catalogs; Vitest; CI workflow | generated |

Needs your call (see Open questions): hash-chained **audit ledger** for every document change,
**QA preset** (`@eristack/qa`, being planned separately) on by default, and whether
fiscal-calendar is truly mandatory for non-accounting ERPs.

## The decisions (the only questions)

About a dozen, asked in this order, each with a recommended default and an "what changes" line.
The first answer fills in many of the rest.

| # | Decision | Options | Default | Notes / constraints |
| --- | --- | --- | --- | --- |
| 1 | **Archetype** | document ERP (orders, invoices, jobs) · inventory + accounting · service/job ERP · custom | document ERP | Presets the modules in #9; custom asks them all |
| 2 | **HTTP framework** | Express · NestJS | Express | Init-time only, cannot be swapped by `add` |
| 3 | **Primary ORM** | Drizzle · Prisma | Drizzle | Owns migrations (one migrator per database) |
| 4 | **Sibling adapter** | none · generate the other ORM's stores too | none | "Both" = primary owns migrations, the sibling reads/writes the same tables; shown with the warning from `stack-defaults` |
| 5 | **Tenancy** | single tenant · schema per tenant | single | Requires Postgres (always true in prod). Adds control routes, per-tenant JWT audience, optional Vercel gateway |
| 6 | **Gateway** | none · Vercel gateway project | none | Only asked when #5 = tenancy and deploy = Vercel |
| 7 | **Frontend** | React + Vite + Tailwind + shadcn (with TanStack Router/Query/Form, Zustand) · API only | React | API-only drops `apps/web` and the UI packages |
| 8 | **Build order** | backend first · Backseat-first (browser mock API, then real backend) | backend first | Backseat-first generates the Horizon A seed spine |
| 9 | **Modules** (multi-select) | documents with lines · accounting (financial ledger) · inventory (stock movement) · costing method (FIFO, LIFO, FEFO, HIFO, LOFO, moving/weighted average, standard) when inventory is on · payments (Stripe, Xendit) · messaging (email, SMS, WhatsApp) · files (storage, PDF, spreadsheet export) | by archetype | Costing is a sub-question, asked only with inventory |
| 10 | **Sign-in extras** | none · OAuth sign-in (pick providers) · OAuth provider for partner apps · API keys for partners | none | Partner routes pull in rate-limit and idempotency ordering |
| 11 | **Extra authorization** | RBAC only · plus attribute policies (ABAC) | RBAC | PBAC for document state is already standard |
| 12 | **Deploy target** | Vercel + hosted Postgres · any Node host | Vercel | Changes the DB driver notes, `vercel.json`, `maxDuration`, memory-store guard |
| 13 | **Project** | name, scope, locales beyond en/id, git init, install | prompts | Not architectural |

Rules between decisions live in code as data (`requires`, `conflicts`, `implies`), not in
`if` chains, so `questions --json` can show them to an agent and `plan` can explain a rejection.

## Blueprint

```jsonc
// eristack.json (committed; the single record of what this app is)
{
  "kind": "erp",
  "blueprint": "1",                 // template/standards generation, drives future upgrade
  "standards": "2026.12",           // erp-standards.yaml version the app was created against
  "answers": {
    "archetype": "document-erp",
    "http": "express",
    "orm": { "primary": "drizzle", "sibling": null },
    "tenancy": { "mode": "schema-per-tenant", "gateway": "vercel" },
    "frontend": "react",
    "buildOrder": "backend-first",
    "modules": ["documents", "payments", "files"],
    "signIn": [],
    "authorization": "rbac",
    "deploy": "vercel"
  },
  "installed": ["eristack-core", "orm-drizzle", "http-express", "tenancy", "gateway-vercel", "…"]
}
```

## How files are produced

**Layered overlays.** `templates/` holds a `base` layer and one directory per feature layer
(`http-express`, `http-nest`, `orm-drizzle`, `orm-prisma`, `tenancy`, `module-accounting`, …).
Each layer has a small `layer.json`:

```jsonc
{ "id": "tenancy", "requires": ["orm-drizzle|orm-prisma"], "conflicts": [],
  "deps": { "@eristack/runtime": "catalog:" }, "scripts": {}, "env": ["TENANCY_BASE_DOMAIN"],
  "patches": [{ "file": "apps/api/src/app.ts", "marker": "// @eristack:middleware", "insert": "…" }] }
```

The composer applies layers in a fixed order, files first, then deterministic patches at named
markers (add a dependency, a script, an env var, a line at a marker). No AST rewriting in v1.
Why layers and not one big template with conditionals: each layer is a real, type-checked
directory in this repo, so a broken layer fails CI in one place.

**Ownership markers.** Generated files carry a header with the layer id and a content hash.
`doctor` and later `upgrade` can tell "still as generated" from "edited by a person", and never
overwrite the second kind.

**Versions.** `@eristack/*` ranges are pinned from the CLI's own build (written the same way as
`site-data.json`), so a given CLI release always generates a combination that CI proved. Third-party
versions (drizzle-orm, express, nest, react, …) come from one `catalog` file in the CLI package.

**Output shape** mirrors the reference consumer `tiga-sekawan-erp`:

```text
apps/api            Express or Nest; thin; calls business
apps/web            React + Vite (omitted for API-only)
packages/contracts  shared Zod request/response types
packages/domain     business layer: use-cases + @eristack cores
packages/db         persistence: schema/*.schema.ts, stores, migrations
eristack.json  AGENTS.md  .github/workflows/ci.yml  turbo.json  pnpm-workspace.yaml
```

`AGENTS.md` in the generated project lists the exact `intent load` commands for what was
installed, so the next agent session starts with the right skills and no guessing.

## What makes it elegant for an AI agent

1. `eristack questions --kind erp --json` returns each decision with `id`, `question`,
   `options[{ value, label, effect }]`, `default`, `requires/conflicts`, and `triggers` (the same
   phrases the recipes use: "multi-tenant", "inventory", "partner api"). The agent matches the
   user's words to answers and asks only about what is genuinely unspecified.
2. `eristack plan --answers a.json --json` shows the result **before** anything is written, with
   reasons for every inclusion and a clear `CONSTRAINT_VIOLATED` when answers conflict.
3. `eristack init --answers a.json --yes --json` is deterministic: same answers, same bytes.
4. Skill `@eristack/cli#cli-init` tells the agent this exact loop. Recipe `new-erp-app` routes
   "new ERP", "start an ERP", "scaffold ERP" to it.
5. After generation the agent runs `eristack doctor --json` and fixes what it reports. `doctor`
   messages name the skill to load, so recovery is one step.

## Verification: how we trust it

- **Resolver tests:** constraints, defaults, rejection messages. Pure and fast.
- **Golden trees:** the exact file list and key files for each preset, snapshot-tested.
- **Matrix smoke (CI):** a pairwise-covering set of answer combinations (about twenty) is
  generated into temp directories, linked to the workspace packages, then `install → schema check →
  typecheck → test → boot the API against Postgres → hit /health and a login`. Nightly runs the
  larger set. A combination that fails is removed from the options until fixed.
- **Reference check:** a documented diff between a generated "document ERP" and
  `tiga-sekawan-erp`, so the template tracks what a real app does.
- **Doctor tests:** deliberately broken fixtures (a float amount, a memory store imported in
  production code, a missing id default) must each be caught.

## Phases

| Phase | Ships | Done when |
| --- | --- | --- |
| **0. Decide** | `erp-standards.yaml`, the decision schema, this plan agreed | You have edited the standards list and answered the open questions |
| **1. Walking skeleton** | engine (blueprint, resolver, composer), `questions`/`plan`/`init`, base layer + Express + Drizzle/Postgres + document ERP | Generated app installs, typechecks, boots, logs in, creates a multi-currency document with numbered lines; CI proves it |
| **2. Choices** | Nest, Prisma and sibling, tenancy (+ gateway), React frontend, Backseat-first, sign-in extras, ABAC | Each option is in the CI matrix and green |
| **3. Modules** | accounting, inventory (+ costing), payments, messaging, files, QA preset | Each module generated and exercised end to end |
| **4. Lifecycle** | `add`, `doctor`, `explain` | Doctor catches the broken fixtures; `add tenancy` works on a generated app |
| **5. Polish and ship** | interactive prompts, docs, three skills, recipe, changeset, publish, `create-eristack` | `pnpm create eristack` works from a clean machine |

Phase 1 is the real risk: it proves the pipeline. Everything after is more layers. It would also
be delegated: layers and templates to Grok (Composer after the reset), the engine and the
standards list reviewed by me.

## The CLI web page: a visual configurator

A distinct page on the site (not a docs page): **pick choices, watch the app assemble.** It is the
same decision set the CLI asks (`decisions.yaml`), rendered as a visual builder, and it ends in the
exact command or `eristack.json` the CLI would take.

- **Layout:** choices on one side, a live illustration of the app on the other. Each choice has its
  own illustration layer; toggling it adds or removes that layer. Multitab shows a tab strip with
  several open documents; tenancy shows `acme.` / `beta.` hosts each with its own database schema;
  idempotency shows a replayed request returning the same result; doc-transitions shows a status graph.
- **One source of truth:** the page reads the same decision schema and standards list the CLI
  does, generated into `site-data.json`. A new decision without an illustration fails a check
  (like web labels today), so the page cannot drift from the CLI.
- **Standards are shown, not asked:** mandatory standards appear as always-on layers (multi-currency,
  doc-numbers) with a lock, so people see what they get for free.
- **Output:** a copyable `pnpm create eristack` line plus the answers JSON for agents; "download
  eristack.json". No account, no server: pure static, in `apps/web`, en + id.
- **Illustrations:** small hand-built SVG/React scenes (shared motion tokens from `@eristack/ui`
  design-system), reduced-motion safe, each with a one-sentence caption linking to its docs page.
- **Phase:** after the resolver exists (phase 1), because the page runs the real resolver in the
  browser to grey out conflicting options. First cut can ship with static illustrations for the
  phase-1 choices only.

Open: illustration style (flat diagram vs. tiny live mini-app) and whether the page lives at
`/cli` or `/start`.

### CLI is a product, not a package, on the site

- **Navbar:** a top-level "CLI" item beside Packages and Docs, linking to the configurator page.
  It is a distinct destination with its own landing, configurator and command reference
  (`init`, `questions`, `plan`, `add`, `doctor`, `explain`).
- **Not in the package list:** `@eristack/cli` is hidden from the Packages index, package count,
  layer groups and the home-page package grid. It stays in `site-data.json` under its own
  `products` key (not `packages`), so counts like "19 packages" stay about libraries.
- **Still real elsewhere:** it keeps its npm page, changeset, `AGENTS.md` skills and recipe.
  Only the site presentation changes: a `kind: "tool"` flag in its `ticket.yaml` drives the split.
- **Checks:** `check-labels` and the web-data check learn the `tool` kind so the CLI needs a navbar
  label but no layer label; the mapping table and docs nav keep working unchanged.
- **Docs location:** its docs render under the CLI section (`/cli/docs/...`), not `/packages/cli`.

## Feeds from the Tiga survey

`planning/items/tiga-library-candidates.md` lists what the reference app still hand-writes. Each
extraction lands in a library first and then **moves into the generated template** (the CLI never
embeds a copy). The ones the ERP template should pick up as they ship: atomic doc-number
incrementer (doc-number standard), `child-delta` (document children persistence), `conditionalGet`
(data-grid/epoch standard), error-catalog heuristics (409 envelope), authorized fetch with 401
refresh (jwt-auth, React layer), register URL sync and the versioned commit queue (multitab and
spreadsheet layers), locale decimal draft (form-ui, id-ID default). `doctor` can then flag apps that
still carry the hand-written version. Until an extraction ships, the template does not include it.

## Open questions (need you)

0. **Ids: decided.** `text` for app-supplied ids (valuation layer ids, ledger entry ids, profile
   ids, anything a caller passes in), native `uuid` for ids the library generates (UUID v7). The
   generated schema bakes this in from phase 1.
1. **Standards list.** Edit the table above: anything to add or drop? In particular: mandatory
   audit ledger, fiscal calendar for every ERP, QA preset on by default.
2. **Name and place.** `@eristack/cli` with bin `eristack` and a `create-eristack` shim, at
   `packages/infrastructure/cli`. OK?
3. **Always a monorepo?** Recommended yes for ERP (matches the canon layout); API-only drops the
   web app but keeps the shape.
4. **Both ORMs.** Allow the sibling adapter as an answer (with the one-migrator warning), or only
   one ORM per app?
5. **Backseat-first** as a real option in v1 or phase 2? (Plan assumes phase 2.)
6. **Versions.** Pin `@eristack/*` at the CLI's release (recommended, reproducible) or always
   resolve latest at run time?
7. **Other kinds.** After ERP, which next: commerce, CMS, partner API, internal tool? Only affects
   how generic the engine must be; nothing is built for them in v1.

## Examples

```bash
# a human
pnpm create eristack my-erp

# an agent
eristack questions --kind erp --json > menu.json          # read the menu
eristack plan --answers answers.json --json               # show the user what they will get
eristack init my-erp --answers answers.json --yes --json  # create it
cd my-erp && eristack doctor --json                       # confirm the standards hold
eristack add tenancy --json                               # later, without starting over
```

## Promotion checklist

- [ ] Package docs updated (source of truth)
- [ ] Intent skills updated
- [ ] `recipes.yaml` + `pnpm sync`
- [ ] `erp-standards.yaml` in ai-knowledge, referenced by `architecture.md`
- [ ] User confirmed finished → delete `wip/cli/`
