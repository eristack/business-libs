---
title: Skeletons
description: Structural page baselines from aria snapshots — crawl skeleton mode, expectSkeleton, reduction rules, platform-free files, and --update-snapshots.
---

# Skeletons

A skeleton is a reduced aria snapshot. It keeps the controls the developer built and drops names that data put on the page. Pixel screenshots are out of scope.

## Crawl

```ts
import { crawl, test } from "@eristack/qa/playwright";

test("crawl", async ({ page }) => {
  await crawl(page, { skeleton: true });
});
```

After each successful visit, the crawl calls `expectSkeleton(page, "<shape>.aria.txt")`. The file name is the route shape (`/` → `root.aria.txt`, `/invoices/:id` → `invoices-id.aria.txt`), so visit order does not change the baseline.

## `expectSkeleton`

```ts
import { expectSkeleton, test } from "@eristack/qa/playwright";

test("invoice page structure", async ({ page }) => {
  await page.goto("/invoices/new");
  await expectSkeleton(page, "invoice-new.aria.txt");
});
```

`target` is a `Page` or a `Locator`. A page snapshots `main` if present, otherwise `body`. `testInfo.snapshotSuffix` is set to `""`, so a baseline written on macOS matches Linux CI.

The assertion is `expect.soft(…).toMatchSnapshot(name)`.

## Reduction

The snapshot is `locator.ariaSnapshot()` YAML, then reduced:

- Keep names for `button`, `tab`, `menuitem`, `textbox`, `combobox`, `checkbox`, `radio`, `switch`, and for `link` inside `navigation`.
- Every other node keeps its role. Headings keep `[level=N]` only.
- Digits in kept names become `#`. Names longer than 40 characters are dropped.
- `/url` property lines and inline text after `:` are dropped.
- Runs of identical sibling subtrees collapse to one line, with no count, so 3 rows and 300 rows match.

## Workflow

1. First run: `pnpm exec playwright test --update-snapshots=missing` (Playwright 1.64+ writes missing files and still passes).
2. Commit `qa/<spec>-snapshots/`.
3. A CI diff is a soft failure; the HTML report shows added or removed controls.
4. Intended UI change: `pnpm exec playwright test --update-snapshots` and commit the new baselines in the same PR.
