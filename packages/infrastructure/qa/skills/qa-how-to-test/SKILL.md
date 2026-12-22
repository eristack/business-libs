---
name: qa-how-to-test
description: >
  From a diff, write the developer-to-QA handoff for an @eristack/qa app: what changed, where
  to look, risky areas, affected journeys by id, risk tier T0 / T1 / T2. T2 runs npx playwright
  mcp against QA_BASE_URL. Findings are advice; a reproducible finding becomes a spec. CI
  pass/fail stays deterministic Playwright.
metadata:
  author: eristack
  version: "0.1"
  type: core
  library: "@eristack/qa"
sources:
  - packages/infrastructure/qa/docs/getting-started.md
  - packages/infrastructure/qa/docs/index.md
  - packages/infrastructure/qa/docs/crawl.md
---

# @eristack/qa how to test

Read the diff. Output a handoff note. Do not decide CI pass/fail.

## Note

1. What changed (files and user-visible behaviour).
2. Where to look (routes, forms, APIs).
3. Risky areas (auth, money, documents, shared state).
4. Affected journeys by id from `qa/journeys.md` (`J1`, `J3`, …).
5. Risk tier:
   - **T0** — automated suite only (`pnpm exec playwright test`).
   - **T1** — quick check against the acceptance criteria, plus the suite.
   - **T2** — exploratory session and a new spec.

## T2

Run `npx playwright mcp` against `QA_BASE_URL` on the changed screens. List findings. Findings are advice. Any reproducible finding becomes a spec:

```ts
import { expect, test, uniqueName } from "@eristack/qa/playwright";

test("J3 invoice total after two lines", { tag: "@J3" }, async ({ page }) => {
  const customer = uniqueName("Customer");
  await page.goto("/invoices/new");
  await page.getByLabel("Customer").fill(customer);
  await expect(page.getByText("Total")).toBeVisible();
});
```

Crawl never clicks; exploratory MCP sessions may click. Keep crawl deny paths (`logout`, `delete`, …) in mind on shared environments.

## Suite facts for the note

- Guard fails on console errors, `pageerror`, HTTP ≥ 500. Ignores `Failed to load resource`.
- CI retries only `INFRA_ERRORS`.
- Skeleton diffs mean a control was added or removed; intended UI updates the baseline in the same PR.

## Do not

- Call a model to mark the build green.
- Change assertions or `allow` as part of exploration.
- Treat an unreproduced finding as a failing test.
