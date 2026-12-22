---
name: qa-tests
description: >
  Write and repair @eristack/qa Playwright specs: journeys.md, planner and generator agents,
  healer may change locators and waits only, role/label selectors, uniqueName, no waitForTimeout,
  lock shared state, tag journey ids, every escaped bug gets a spec. Import test from
  @eristack/qa/playwright so the guard runs.
metadata:
  author: eristack
  version: "0.1"
  type: core
  library: "@eristack/qa"
sources:
  - packages/infrastructure/qa/docs/getting-started.md
  - packages/infrastructure/qa/docs/guard.md
  - packages/infrastructure/qa/docs/index.md
---

# @eristack/qa tests

AI writes and repairs tests. Deterministic Playwright tests are the CI gate. Nothing that decides pass/fail calls a model.

## Generate

Seed Playwright's planner and generator from `qa/journeys.md` (`npx playwright init-agents --loop=claude`). Specs carry the journey id as a tag.

```ts
import { expect, test, uniqueName } from "@eristack/qa/playwright";

test("J3 create invoice", { tag: "@J3" }, async ({ page }) => {
  const customer = uniqueName("Customer");
  await page.goto("/invoices/new");
  await page.getByLabel("Customer").fill(customer);
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: customer })).toBeVisible();
});
```

## Repair

The healer may change locators and waits. It never changes assertions, tags, or `allow`. Those need a human.

## Rules

- Role and label selectors first. Add `data-testid` in app code where those fail.
- `uniqueName` for every record the test creates.
- No `waitForTimeout`.
- Shared state uses `{ lock: "<name>" }` on the test, never `workers: 1`.
- Tag with the journey id (`@J3`).
- Every escaped bug gets a spec or a journey step.
- A flaky test becomes `test.fixme` with a reason the same day.

```ts
import { expect, test } from "@eristack/qa/playwright";

test("J1 dashboard", { tag: "@J1", lock: "qa-user-profile" }, async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
});
```

Import `test` and `expect` from `@eristack/qa/playwright`. The auto guard fails the test on console errors, `pageerror`, and HTTP ≥ 500. Console lines starting with `Failed to load resource` are ignored. CI retries only `INFRA_ERRORS`.

## Do not

- Weaken an assertion to make CI green.
- Add `allow` patterns without a human and a reason.
- Call a model from the test runner.
