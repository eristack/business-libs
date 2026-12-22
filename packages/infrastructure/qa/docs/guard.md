---
title: Guard
description: Auto Playwright fixture that fails a test on console errors, uncaught exceptions and HTTP 5xx — allow patterns, enabled flag, and why Failed to load resource is ignored.
---

# Guard

Import `test` from `@eristack/qa/playwright`. The `guard` fixture is `{ auto: true }`. It watches the test `page` and every popup (`context.on("page")`).

## What it collects

| Source | Collected |
| --- | --- |
| `console` type `error` | Yes, unless the text starts with `Failed to load resource` |
| `pageerror` | Yes |
| Response status ≥ 500 | Yes, any origin |
| Response status 4xx | No — apps return 401, 404 and 409 on purpose |

Console lines that start with `Failed to load resource` are ignored. They duplicate the network error (and the favicon 404 is everywhere). The response listener still fails the test on 5xx.

After the test body, leftover issues that do not match `allow` fail the test:

```
QA guard:
- console error: Cannot read properties of undefined (reading 'total') (page http://localhost:5173/invoices)
- pageerror: boom (page http://localhost:5173/)
- response http://localhost:3000/api/invoices 500 (page http://localhost:5173/invoices)
```

That message does not match `INFRA_ERRORS`, so CI does not retry it.

## Allow and disable

App-wide, on `defineQaConfig`:

```ts
import { defineQaConfig } from "@eristack/qa/playwright";

export default defineQaConfig({
  devUrl: "http://localhost:5173",
  allow: [
    /ResizeObserver loop/, // Chromium reports this on layout; the page stays usable
  ],
});
```

Per file or test:

```ts
import { test } from "@eristack/qa/playwright";

test.use({ guard: { allow: [/third-party analytics/], enabled: true } });

test("dashboard", async ({ page }) => {
  await page.goto("/");
});
```

Each `allow` entry is a `RegExp`. It matches the issue `message`, or the string `"<type> <message> <pageUrl>"`. Put a comment on every pattern that says why the noise is allowed.

`enabled: false` turns collection off for that test.

The crawl uses the same collection rules, scoped per page, with its own `allow` list. See [Crawl](./crawl.md).
