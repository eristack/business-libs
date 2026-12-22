---
title: Overview
description: Playwright QA preset for web apps — defineQaConfig, an auto guard that fails tests on console errors, page errors and 5xx, loginSetup, uniqueName, crawl, and page skeletons via expectSkeleton.
---

# @eristack/qa

`@eristack/qa` is a Playwright preset for web-app QA. The app config shrinks to a few lines. Every test that imports `test` from this package fails on console errors, uncaught exceptions and HTTP 5xx, with no extra assertions. A crawl walks same-origin links and can keep a structural skeleton of each page.

Requires **Playwright ≥ 1.66** and **Node ≥ 22**. One entry: `@eristack/qa/playwright`. Peer: `@playwright/test >=1.66 <2`.

## Exports

| Export | Does |
| --- | --- |
| `defineQaConfig(options, overrides?)` | Full Playwright config: `testDir: "qa"`, parallel workers, CI retries, reporters, `baseURL`, optional `webServer` and login projects |
| `INFRA_ERRORS` | Regex of infrastructure failures that CI may retry |
| `test`, `expect` | Playwright's, with the auto `guard` fixture |
| `loginSetup(options)` | Registers the `login` setup test that signs in and writes `storageState` |
| `uniqueName(prefix)` | `"Customer qa-7f3a-1"` — unique per worker, so tests can write to a shared database |
| `crawl(page, options?)` | Breadth-first visit of same-origin links; soft-fails per page; attaches `crawl.json` |
| `expectSkeleton(target, name)` | Reduced aria snapshot compared with a platform-free baseline |

Types: `QaConfigOptions`, `QaPlaywrightConfig`, `GuardOptions`, `LoginSetupOptions`, `CrawlOptions`, `CrawlPage`, `CrawlReport`, `SkeletonTarget`.

## Env contract

| Variable | Meaning |
| --- | --- |
| `QA_BASE_URL` | Environment under test. Unset or empty → `devUrl`, and `webServer` when `devServer` is set |
| `QA_USER`, `QA_PASSWORD` | Login for `loginSetup`. Unset `QA_USER` → no setup project and no `storageState` |

## What an app writes

```ts
// playwright.config.ts
import { defineQaConfig } from "@eristack/qa/playwright";

export default defineQaConfig({
  devServer: "pnpm run dev",
  devUrl: "http://localhost:5173",
});
```

```ts
// qa/auth.setup.ts
import { loginSetup } from "@eristack/qa/playwright";

loginSetup({ path: "/login" });
```

```ts
// qa/crawl.spec.ts
import { crawl, test } from "@eristack/qa/playwright";

test("crawl", async ({ page }) => {
  await crawl(page, { skeleton: true });
});
```

```ts
// qa/invoice.spec.ts
import { test, expect, uniqueName } from "@eristack/qa/playwright";

test("J3 create invoice", { tag: "@J3" }, async ({ page }) => {
  const customer = uniqueName("Customer");
  await page.goto("/invoices/new");
  await page.getByLabel("Customer").fill(customer);
  await expect(page.getByRole("heading", { name: "New invoice" })).toBeVisible();
});
```

Put `qa/.auth/` in `.gitignore`. Commit skeleton baselines (`qa/crawl.spec.ts-snapshots/`). Keep journeys in `qa/journeys.md`.

## Behaviour to know

- The **guard** ignores console lines that start with `Failed to load resource`. Those duplicate network errors; the response check covers status ≥ 500. Status 4xx is ignored.
- **Retries** run only in CI, and only when the failure message matches `INFRA_ERRORS`. Guard failures, assertion failures and crawl soft-failures are not retried. Local runs use `retries: 0`.
- **`crawl` never clicks or submits.** It only follows `a[href]` with `page.goto`. Paths matching `logout|signout|sign-out|delete|remove|destroy` are skipped.

## Next

- [Getting started](./getting-started.md) — install, the three files, env, CI workflow
- [Guard](./guard.md) — what fails a test, `allow`, `enabled`
- [Crawl](./crawl.md) — link rules, route shapes, session loss, `crawl.json`
- [Skeletons](./skeletons.md) — reduction rules, baselines, `expectSkeleton`
