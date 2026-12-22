---
name: qa-setup
description: >
  Wire @eristack/qa into a web app: Node 22, Playwright >= 1.66, defineQaConfig, loginSetup,
  crawl, env QA_BASE_URL / QA_USER / QA_PASSWORD, qa/.auth gitignore, GitHub Actions qa.yml,
  then crawl green, allow remaining guard noise with a reason, turn on skeleton and commit
  baselines. Done when crawl passes on staging with skeletons.
metadata:
  author: eristack
  version: "0.1"
  type: core
  library: "@eristack/qa"
sources:
  - packages/infrastructure/qa/docs/getting-started.md
  - packages/infrastructure/qa/docs/index.md
  - packages/infrastructure/qa/docs/guard.md
  - packages/infrastructure/qa/docs/crawl.md
  - packages/infrastructure/qa/docs/skeletons.md
---

# @eristack/qa setup

Install the preset, add the three files, get `crawl` green, then turn on skeletons.

## Install

Node ≥ 22. Playwright ≥ 1.66. Peer `@playwright/test`.

```ts
import { defineQaConfig } from "@eristack/qa/playwright";

export default defineQaConfig({
  devServer: "pnpm run dev",
  devUrl: "http://localhost:5173",
});
```

`pnpm add -D @eristack/qa @playwright/test` then `pnpm exec playwright install --with-deps chromium`.

## Files

```ts
import { loginSetup } from "@eristack/qa/playwright";

loginSetup({ path: "/login" });
```

```ts
import { crawl, test } from "@eristack/qa/playwright";

test("crawl", async ({ page }) => {
  await crawl(page, { skeleton: false });
});
```

```ts
import { expect, test, uniqueName } from "@eristack/qa/playwright";

test("home", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading")).toBeVisible();
  uniqueName("Customer");
});
```

Put specs under `qa/`. Add `qa/.auth/` to `.gitignore`. Write `qa/journeys.md` with the top journeys.

SSO-only apps write their own `qa/*.setup.ts` and save `qa/.auth/user.json`.

## Env

- `QA_BASE_URL` — deployed app. Unset or empty → `devUrl` and optional `devServer`.
- `QA_USER`, `QA_PASSWORD` — `loginSetup`. Unset `QA_USER` → no setup project.

A frontend whose API is in another repo points the CI dev server at staging through the app env (for example `VITE_API_URL`).

## CI

Copy `docs/getting-started.md` workflow `.github/workflows/qa.yml`: Node 22, pnpm, `playwright install --with-deps chromium`, secrets `QA_BASE_URL` / `QA_USER` / `QA_PASSWORD`, upload `playwright-report` on failure. Mark the check required.

Optional: `npx playwright init-agents --loop=claude` so planner, generator and healer can write specs later.

## Order

1. Crawl without skeletons until it passes on the local server.
2. Remaining guard noise goes in `defineQaConfig({ allow })` or `crawl({ allow })`. Each pattern has a comment with the reason.
3. Set `skeleton: true`, run `--update-snapshots=missing`, commit `qa/crawl.spec.ts-snapshots/`.
4. Done when crawl passes on staging with skeletons.

## Retries and guard

CI retries only `INFRA_ERRORS`. Guard failures are not retried. The guard ignores console lines starting with `Failed to load resource`. Crawl never clicks or submits.

## Do not

- Import `test` from `@playwright/test` in app specs (the guard would not run).
- Commit `qa/.auth/`.
- Put assertion or `allow` changes in a healer pass.
