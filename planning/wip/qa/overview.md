---
status: draft
topic: qa
promotes-to:
  - packages/infrastructure/qa/docs/getting-started.md
skills:
  - "@eristack/qa#qa-setup"
  - "@eristack/qa#qa-tests"
  - "@eristack/qa#qa-how-to-test"
recipes:
  - qa-web-app
---

# @eristack/qa — overview

## Problem

Most client web apps are tested by hand. The few with end-to-end tests each set up Playwright
their own way (config, login, env vars), run serially against a shared database, and only catch
what someone thought to assert. Regressions are still found by people clicking around.

## Idea

One small package that makes the repeatable part of QA something you install:

1. **A Playwright preset**: the app's config shrinks to a few lines, and **every test
   automatically fails** on console errors, uncaught exceptions and 5xx responses, with no
   assertions written. Retries can never hide a real bug.
2. **A crawl test** that visits every reachable page under those same checks, and keeps a
   **structural skeleton** of each page (via aria snapshots), so a missing button, field or
   section on any page shows up as a diff. That is regression coverage before anyone writes a
   test.
3. **Three skills** that carry the testing rules into every repo, and plug Playwright's own AI
   agents (planner, generator, healer, MCP) into that workflow.

Everything runs through plain `playwright test`: one runner, one report, one CI step.

## Principle for AI

**AI writes and repairs tests; deterministic tests are the gate.** AI agents generate specs from
`journeys.md`, repair broken locators, explore risky changes and draft handoff notes. Nothing
that decides pass/fail in CI calls a model.

## Tech choices

Requires **Playwright ≥ 1.66** and **Node ≥ 22** (Playwright 1.65 dropped Node 20).

| Tech | Since | Used for |
| --- | --- | --- |
| **Conditional retries** (`retries: [{ count, condition }]`) | 1.66 | Retry only infrastructure errors (crashed target, dead worker, network reset). Assertion and guard failures are never retried, so a flaky bug can't pass on retry 2. |
| **Deferred retries** (`retryStrategy: "deferred"`) | 1.66 | Retries queue after first attempts and still run in parallel: faster CI, and a retry doesn't run next to the test that just broke shared state. |
| **`locateOnlyVisible`** | 1.66 | Locators skip hidden duplicates (responsive menus, closed modals, off-screen drawers), a top cause of strict-mode flakes in admin UIs. |
| **Aria snapshots** (`page.ariaSnapshot()`) | 1.59 | The crawl's page skeletons: structural regression on every page, with no pixel flakiness. |
| **Text snapshot files** (`toMatchSnapshot`, `--update-snapshots=missing` passes) | 1.64 | Skeleton baselines, diffs in the HTML report, accept with `--update-snapshots`. No custom baseline code. |
| **Named locks** (`{ lock: "name" }`, `-exclusive-`) | 1.63, 1.65 | Tests that touch shared state lock it instead of forcing the whole suite to `workers: 1`. |
| **`--shuffle`** | 1.64 | Nightly runs in random order to expose order-dependent tests; the seed is printed to reproduce. |
| **`failures` reporter, `html` `onlyFailures`** | 1.65 | Quiet CI logs and small reports that hold only what broke. |
| **Aria snapshot in error context** | 1.60 | Failures carry the page structure, which is what the healer agent (and a person) needs to fix a locator. |
| **Test agents**: planner, generator, healer (`npx playwright init-agents --loop=claude`) | 1.56 | Generate specs from `journeys.md`, and repair locators when the UI moves. Used by the `qa-tests` skill; no code in this package. |
| **Bundled MCP** (`npx playwright mcp`) | 1.62 | AI exploratory session on risky (T2) changes, from the `qa-how-to-test` skill. No extra install. |
| **`reducedMotion: "reduce"`** | context option | Kills animation timing flakes. |

**Considered and rejected**

| Option | Why not |
| --- | --- |
| Natural-language runtime steps (Stagehand, Midscene) | Non-deterministic, model cost on every run, and much slower (one evaluation measured 45.8s against 1.9s for the same test). Fine for exploring, wrong for a gate. |
| Runtime self-healing locators | Silently passes when the UI really changed. The healer agent proposes a diff that a human reviews. |
| Pixel visual regression | Per-OS and per-environment baselines and font flakiness. Aria skeletons catch structural breaks for a fraction of the noise; add pixels later if styling regressions turn out to matter. |
| `failOnFlakyTests` | With conditional retries, the only retries left are infrastructure blips; failing CI on those would be noise. |
| axe accessibility in v1 | An extra dependency; add as a crawl option later. |

## Scope

**In:** preset (config, guard, retries, defaults), `loginSetup`, `uniqueName`, `crawl` with
skeletons, three skills, docs with a copy-paste CI workflow.

**Not now:** standalone CLI, scaffolder, journey coverage checker, axe, pixel visuals, Slack or
report output, preview environments, mobile.

## Public surface

One entry, `@eristack/qa/playwright`. Peer dependency `@playwright/test >=1.66 <2`. No other
dependencies.

| Export | Does |
| --- | --- |
| `defineQaConfig(options, overrides?)` | Returns a full Playwright config (below). |
| `test`, `expect` | Playwright's, extended with the auto `guard` fixture. |
| `loginSetup(options)` | Registers the setup test that signs in once and saves `storageState`. |
| `crawl(options)` | Registers the crawl test. |
| `uniqueName(prefix)` | `"Customer qa-7f3a-3"`: unique per run, so tests can write to shared DBs and run in parallel. |

### Env contract: identical in every repo

| Variable | Meaning |
| --- | --- |
| `QA_BASE_URL` | Environment under test. Unset → start the local dev server. |
| `QA_USER`, `QA_PASSWORD` | Login for `loginSetup`. Unset → no login (public site). |

### What an app writes

```ts
// playwright.config.ts
import { defineQaConfig } from "@eristack/qa/playwright";
export default defineQaConfig({ devServer: "npm run dev", devUrl: "http://localhost:5173" });

// qa/auth.setup.ts
import { loginSetup } from "@eristack/qa/playwright";
loginSetup({ path: "/login" });

// qa/crawl.spec.ts
import { crawl } from "@eristack/qa/playwright";
crawl({ skeleton: true });

// qa/invoice.spec.ts: a normal test; the guard applies automatically
import { test, expect, uniqueName } from "@eristack/qa/playwright";
test("J3 create invoice", { tag: "@J3" }, async ({ page }) => {
  const customer = uniqueName("Customer");
  // …
});
```

Plus `qa/journeys.md`, the CI workflow from the docs, and `qa/.auth/` in `.gitignore`.
Skeleton baselines (`qa/crawl.spec.ts-snapshots/`) are committed.

## Behaviour and build notes

### `defineQaConfig`

- `testDir: "qa"`, `fullyParallel: true`, `forbidOnly: !!CI`.
- Retries (CI only; locally `0`):
  ```ts
  retries: [
    { count: 0 },
    { count: 2, condition: /Target crashed|worker process exited unexpectedly|net::ERR_|ECONNRESET|socket hang up/ },
  ],
  retryStrategy: "deferred",
  ```
  Export the regex as `INFRA_ERRORS` so apps can extend it rather than replace it.
- `use`: `baseURL` = `QA_BASE_URL || devUrl` (empty string counts as unset; CI passes `""` on PRs), `locateOnlyVisible: true`,
  `reducedMotion: "reduce"`, `trace: "retain-on-failure"`, `screenshot: "only-on-failure"`,
  `video: "retain-on-failure"`.
- Reporters: CI → `[["failures"], ["html", { open: "never", onlyFailures: true }]]`;
  local → `[["list"], ["html", { open: "never" }]]`.
- `webServer` only when `QA_BASE_URL` is unset (`reuseExistingServer: !CI`).
- Projects: `setup` (matches `*.setup.ts`) → `chromium` with `dependencies: ["setup"]` and
  `storageState: "qa/.auth/user.json"`. When `QA_USER` is unset, omit both.
- `overrides`: raw Playwright config, shallow-merged last.

### `guard` (auto fixture)

- `{ auto: true }`. Listens on the test's `page` and any popup (`context.on("page")`).
- Collects: `console` messages of type `error`, `pageerror`, and responses with status ≥ 500 (any
  origin; the API is often on another port). 4xx is ignored (apps legitimately return
  401/404/409).
- **Ignore console lines starting with `Failed to load resource`.** They duplicate network errors
  (and the favicon 404 is everywhere); the response check covers the real ones.
- After `use()`, fail with a readable list (type, message or URL + status, page URL) for anything
  not matching `allow`. Guard messages must **not** match `INFRA_ERRORS`, so they are never
  retried.
- Options: `test.use({ guard: { allow: [/pattern/], enabled: true } })`, and app-wide `allow` in
  `defineQaConfig`. Each allow entry carries a comment saying why (a skill rule, not code).

### `loginSetup`

- Goes to `path`, fills credentials from `QA_USER`/`QA_PASSWORD`, submits, waits until the URL
  leaves `path`, then saves `storageState`.
- Default selectors: user = first `input[type=email]`, else first text input, in the form that
  contains `input[type=password]`; submit = `button[type=submit]` in that form. Overridable:
  `{ user, password, submit }` selectors, or `{ fill: async (page) => … }`.
- SSO-only apps write their own `*.setup.ts` (standard Playwright); document it.

### `crawl`

Registers one test (`crawl`) that walks the app breadth-first from `start` (`/`) and soft-fails
per page, so one run lists every broken page.

- **Checks per page:** the guard's collection (scoped per page), navigation status ≥ 400, and
  blank page (`body.innerText.trim().length < 20`).
- **Navigation:** `page.goto(url, { waitUntil: "load" })`, then `networkidle` with about a 3s
  timeout, **continuing on timeout** (SPAs render links late).
- **Links:** `a[href]` resolved to absolute, same origin only, hash dropped; skip `mailto:`,
  `tel:`, `download`, and file extensions (`.pdf .csv .xlsx .zip`, …).
- **Deny list** (case-insensitive, on the path): `logout|signout|sign-out|delete|remove|destroy`.
  The crawl only navigates and never clicks or submits, so it is safe on shared environments.
- **Route shapes:** replace numeric, UUID and long-hex segments with `:id`; visit at most
  `perShape` (1) URLs per shape. Without this, a list of 5,000 records is 5,000 pages.
- **Lost session:** landing on the login path fails with "session lost at <url>" and stops.
- **Options:** `start`, `routes` (seed paths only reachable by buttons), `maxPages` (100),
  `perShape` (1), `deny`, `allow`, `skeleton` (false). Set `test.setTimeout` from `maxPages`.
- **Output:** one soft failure per broken page (`"/invoices/:id: console error: Cannot read
  properties of undefined (reading 'total')"`), plus an attached `crawl.json` of pages visited.

### Page skeletons (`crawl({ skeleton: true })`)

Structural regression on every crawled page, with no tests written.

- Per route shape: `page.locator("main").or(page.locator("body")).first().ariaSnapshot()`, then
  reduce it to a skeleton, then `expect.soft(skeleton).toMatchSnapshot(\`${slug(shape)}.aria.txt\`)`.
- **Reduction rules** (pure function, unit-tested). The aim is to keep what the developer built
  and drop what the data put there:
  - Keep names only for controls and navigation: `button`, `link` inside `navigation`, `tab`,
    `menuitem`, and the labels of `textbox`, `combobox`, `checkbox`, `radio`, `switch`.
  - Everything else keeps only its role (and heading level): `heading [level=2]`, `table`,
    `row`, `cell`, `listitem`, `img`.
  - Collapse runs of identical sibling lines into one line, with no count, so 3 rows and 300
    rows produce the same skeleton.
  - Replace digits in kept names with `#`; drop names longer than 40 characters.
- **Platform-free baselines:** set `testInfo.snapshotSuffix = ""` inside the crawl, so a
  baseline written on a Mac matches on Linux CI.
- **Workflow:** first run `--update-snapshots=missing` (passes since 1.64) and commit the
  baselines. A diff in CI is a soft failure that shows the exact added or removed controls in the
  HTML report. Intended change → `--update-snapshots` and commit.
- Shapes visited in a different order still map to the same file, because the file name is the
  shape, not the URL.

### `uniqueName`

`${prefix} qa-${runId}-${n}`: `runId` = 4 random hex chars at module load, `n` a counter. Each
worker is its own process; that's enough.

## `qa/journeys.md` (convention, no code)

```md
## J1 Sign in and reach the dashboard @critical
- Sign in as the QA user
- Dashboard shows the user's name

## J3 Create an invoice @critical
- Create an invoice for a new customer with two lines
- It appears at the top of the list with the right total
```

Stable ids, plain steps, top 5–15 journeys by business impact. Specs carry the id as a tag
(`@J3`). The file doubles as the **seed for Playwright's planner agent**.

## Skills

| Skill | For |
| --- | --- |
| `qa-setup` | Wire an app: Node 22 + Playwright 1.66 upgrade, install, the three files, env vars, `.gitignore`, CI workflow, `npx playwright init-agents --loop=claude`. Get `crawl` green, put remaining noise in `allow` (each with a reason), then turn on `skeleton` and commit baselines. Done = crawl passes on staging with skeletons. |
| `qa-tests` | Journeys and specs. **Generate** with the planner and generator agents seeded from `journeys.md`; **repair** with the healer, which may change locators and waits but **never assertions, tags or `allow`**; those need a human. Rules: role/label selectors first, `data-testid` added in app code where they fail; `uniqueName` for every record created; no `waitForTimeout`; shared state uses `{ lock: "<name>" }`, never `workers: 1`; tag with the journey id; **every escaped bug gets a spec or a journey step**; a flaky test becomes `test.fixme` with a reason the same day. |
| `qa-how-to-test` | From a diff: what changed, where to look, risky areas, affected journeys (by id), risk tier (T0 automated only / T1 quick check against acceptance criteria / T2 exploratory + new spec). **For T2**, run an exploratory session with `npx playwright mcp` against `QA_BASE_URL` on the changed screens and list findings. Findings are advice; any reproducible one becomes a spec. Output is the developer → QA handoff note. |

## CI workflow (in docs, copy-paste)

```yaml
# .github/workflows/qa.yml
on: { pull_request: {}, schedule: [{ cron: "0 18 * * *" }], workflow_dispatch: {} }
jobs:
  qa:
    runs-on: ubuntu-latest
    env:
      # PRs test their own build (empty → dev server); the nightly run tests staging.
      QA_BASE_URL: ${{ github.event_name == 'schedule' && vars.QA_BASE_URL || '' }}
      QA_USER: ${{ vars.QA_USER }}
      QA_PASSWORD: ${{ secrets.QA_PASSWORD }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npx playwright test ${{ github.event_name == 'schedule' && '--shuffle' || '' }}
      - uses: actions/upload-artifact@v4
        if: failure()
        with: { name: playwright-report, path: playwright-report }
```

Leave `QA_BASE_URL` unset to test the PR's own build via the dev server; set it to test staging.
The nightly run shuffles test order.

## Where it runs

| When | Runs against | Role |
| --- | --- | --- |
| Before push (engineer or their agent: `npx playwright test`) | Local dev server | Fast feedback, optional |
| Every pull request | The PR's own build (dev server in CI, `QA_BASE_URL` unset) | **The gate**: a red check blocks merge, so broken code never reaches staging |
| Nightly | Staging (`QA_BASE_URL` set on the scheduled run) | Catches breakage from other repos, e.g. a backend change that breaks this frontend |

- **Blocking needs the check marked required** (a ruleset or branch protection). Set it org-wide
  if the GitHub plan allows organization rulesets; otherwise once per repo. This is the only
  per-repo step, and the docs should say so.
- **The PR build needs an API.** For a frontend whose backend lives in another repo, the CI dev
  server points at the staging API through the app's own env var (e.g. `VITE_API_URL`). The
  `qa-setup` skill sets this up. Running frontend and backend together in CI (Docker Compose) is
  out of scope for v1.
- **Skeleton diffs block too, on purpose:** an intended UI change updates its baseline in the
  same PR, so the reviewer sees which controls were added or removed.

## Package and tests

- Path `packages/infrastructure/qa`; imports no other `@eristack/*`.
- Pure functions in their own modules (no Playwright import), unit-tested: link filtering, route
  shapes, skeleton reduction, `uniqueName`.
- Browser tests run real Chromium against a tiny static fixture site (`tests/fixtures/site`): a
  clean page, a console error, a thrown exception, a 500 request, a blank page, a login form, a
  `/logout` link that must not be followed, `/items/1..50` that must collapse to one shape, and a
  page served in two variants (a button removed) that must produce a skeleton diff.
- Repo CI needs `playwright install chromium` for this package (cache it).

## Build order

1. Preset (`defineQaConfig`, `guard`, retries, defaults) + `loginSetup` + `uniqueName`.
2. `crawl`.
3. Skeletons.
4. Skills + `docs/getting-started.md` (with the CI workflow) + recipe row + site entry +
   changeset (`minor`, 0.1.0), per CONTRIBUTING's definition of done.

## Verify while building

- The exact `retries` rule semantics in 1.66 ("largest matching count applies; the latest failed
  attempt decides"). Write one fixture test that throws a guard error and assert it ran once.
- The shape of `ariaSnapshot()` YAML for the reduction rules: snapshot the fixture pages first
  and write the reducer against real output.
- 1.65 and 1.66 aria snapshot changes (`[required]` markers, unrendered text excluded): pin the
  peer range so skeleton baselines don't churn on a minor upgrade.

## Promotion checklist

- [ ] Package docs updated (source of truth)
- [ ] Intent skills updated
- [ ] `recipes.yaml` + `pnpm sync`
- [ ] User confirmed finished → delete `wip/qa/`
