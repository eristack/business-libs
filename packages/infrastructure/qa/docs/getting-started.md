---
title: Getting started
description: Install @eristack/qa, wire defineQaConfig, loginSetup, crawl and a guarded spec, set QA_BASE_URL / QA_USER / QA_PASSWORD, and copy the GitHub Actions workflow that runs Playwright on Node 22 with pnpm.
---

# Getting started

## Install

```bash
pnpm add -D @eristack/qa @playwright/test
pnpm exec playwright install --with-deps chromium
```

Node 22 or newer. Playwright 1.66 or newer.

## 1. Config

```ts
// playwright.config.ts
import { defineQaConfig } from "@eristack/qa/playwright";

export default defineQaConfig({
  devServer: "pnpm run dev",
  devUrl: "http://localhost:5173",
});
```

`defineQaConfig` sets `testDir: "qa"`, `fullyParallel: true`, and `forbidOnly` when `CI` is set.

`baseURL` is `QA_BASE_URL` when that variable is non-empty after trim; otherwise `devUrl`. An empty `QA_BASE_URL` (CI often passes `""` on pull requests) counts as unset.

`webServer` is added only when `QA_BASE_URL` is unset **and** `devServer` is set. `reuseExistingServer` is true locally and false in CI.

When `QA_USER` is set, projects are `setup` (`*.setup.ts`) then `chromium` with `dependencies: ["setup"]` and `storageState: "qa/.auth/user.json"`. When `QA_USER` is unset, setup files are ignored and tests run without saved login.

`use` also sets `locateOnlyVisible: true`, `reducedMotion: "reduce"`, `trace: "retain-on-failure"`, `screenshot: "only-on-failure"`, `video: "retain-on-failure"`, and `guard: { allow, enabled: true }`. Pass `allow` on `defineQaConfig` for app-wide guard exceptions. Each pattern should have a comment in the app config saying why it is allowed.

The second argument is a raw Playwright config, shallow-merged last.

### Retries

Local: `retries: 0`. CI:

```ts
retries: [{ count: 0 }, { count: 2, condition: INFRA_ERRORS }],
retryStrategy: "deferred",
```

`INFRA_ERRORS` is `/Target crashed|worker process exited unexpectedly|net::ERR_|ECONNRESET|socket hang up/`. Playwright retries a failure only when the latest error message matches. Guard messages start with `QA guard:` and do not match, so a real bug cannot pass on a later attempt. Extend the regex in `overrides` if the app has extra infrastructure errors; keep the original pattern.

Reporters: CI uses `failures` plus HTML with `onlyFailures: true`. Local uses `list` plus HTML. Both set `open: "never"`.

## 2. Login setup

```ts
// qa/auth.setup.ts
import { loginSetup } from "@eristack/qa/playwright";

loginSetup({ path: "/login" });
```

`loginSetup` registers a test named `login`. It skips when `QA_USER` or `QA_PASSWORD` is unset. Otherwise it opens `path`, fills credentials, submits, waits until the pathname leaves `path`, and writes `storageState` (default `qa/.auth/user.json`).

Default fields: the first form that contains `input[type=password]`; user is the first `input[type=email]`, else the first text input; password is `input[type=password]`; submit is `button[type=submit]` in that form.

Override with `{ user, password, submit }` selectors, or `{ fill: async (page) => { … } }` for a custom sequence. SSO-only apps write their own `*.setup.ts` with Playwright and save the same `storageState` path.

Add `qa/.auth/` to `.gitignore`.

## 3. Crawl

```ts
// qa/crawl.spec.ts
import { crawl, test } from "@eristack/qa/playwright";

test("crawl", async ({ page }) => {
  await crawl(page, { start: "/", skeleton: true });
});
```

`crawl` is a helper. The spec registers the test. First run without `skeleton` until the crawl is green, then turn skeletons on. See [Crawl](./crawl.md) and [Skeletons](./skeletons.md).

## 4. A guarded spec

```ts
// qa/invoice.spec.ts
import { test, expect, uniqueName } from "@eristack/qa/playwright";

test("J3 create invoice", { tag: "@J3" }, async ({ page }) => {
  const customer = uniqueName("Customer");
  await page.goto("/invoices/new");
  await page.getByLabel("Customer").fill(customer);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: customer })).toBeVisible();
});
```

Import `test` and `expect` from `@eristack/qa/playwright` so the guard runs. Use `uniqueName` for every record the test creates. See [Guard](./guard.md).

## 5. Journeys

```md
## J1 Sign in and reach the dashboard @critical
- Sign in as the QA user
- Dashboard shows the user's name

## J3 Create an invoice @critical
- Create an invoice for a new customer with two lines
- It appears at the top of the list with the right total
```

Stable ids, plain steps, the top 5–15 journeys by business impact. Specs carry the id as a tag (`@J3`).

## 6. Run

```bash
pnpm exec playwright test
```

Leave `QA_BASE_URL` unset to hit the local dev server. Set `QA_BASE_URL`, `QA_USER` and `QA_PASSWORD` to hit a deployed environment.

## 7. CI

Copy this workflow. Mark the `qa` check required in branch protection (or an organization ruleset) so a red run blocks merge.

```yaml
# .github/workflows/qa.yml
name: qa
on:
  pull_request: {}
  schedule:
    - cron: "0 18 * * *"
  workflow_dispatch: {}
jobs:
  qa:
    runs-on: ubuntu-latest
    env:
      # PRs test their own build (empty → dev server). Nightly tests staging.
      QA_BASE_URL: ${{ github.event_name == 'schedule' && secrets.QA_BASE_URL || '' }}
      QA_USER: ${{ secrets.QA_USER }}
      QA_PASSWORD: ${{ secrets.QA_PASSWORD }}
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm exec playwright install --with-deps chromium
      - run: pnpm exec playwright test ${{ github.event_name == 'schedule' && '--shuffle' || '' }}
      - uses: actions/upload-artifact@v4
        if: failure()
        with:
          name: playwright-report
          path: playwright-report
```

Store `QA_BASE_URL`, `QA_USER` and `QA_PASSWORD` as repository secrets. Pull requests leave `QA_BASE_URL` empty so the workflow starts the app's `devServer`. The nightly schedule sets `QA_BASE_URL` from the secret and passes `--shuffle`.

A frontend whose API lives in another repo points the CI dev server at the staging API through the app's own env var (for example `VITE_API_URL`). Running frontend and backend together in CI is outside this package.

## Where it runs

| When | Target | Role |
| --- | --- | --- |
| Before push (`pnpm exec playwright test`) | Local dev server | Fast feedback |
| Every pull request | The PR's own build (`QA_BASE_URL` empty) | Gate: a red check blocks merge |
| Nightly | Staging (`QA_BASE_URL` secret) | Catches breakage from other repos |

Skeleton diffs block too. An intended UI change updates its baseline in the same PR.
