# @eristack/qa

Playwright QA preset: every test fails on console errors, uncaught exceptions and 5xx responses; `crawl` visits same-origin pages and can keep a structural skeleton of each.

```ts
import { defineQaConfig } from "@eristack/qa/playwright";

export default defineQaConfig({
  devServer: "pnpm run dev",
  devUrl: "http://localhost:5173",
});
```

```ts
import { crawl, loginSetup, test, uniqueName } from "@eristack/qa/playwright";

loginSetup({ path: "/login" });

test("crawl", async ({ page }) => {
  await crawl(page, { skeleton: true });
});

test("create customer", async ({ page }) => {
  await page.goto("/customers/new");
  await page.getByLabel("Name").fill(uniqueName("Customer"));
});
```

Env: `QA_BASE_URL`, `QA_USER`, `QA_PASSWORD`. See [getting started](./docs/getting-started.md).
