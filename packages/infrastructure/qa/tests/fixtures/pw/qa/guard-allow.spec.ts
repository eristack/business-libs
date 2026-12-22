import { test } from "../../../../src/playwright/index.js";

test.use({ guard: { allow: [/fixture console boom/], enabled: true } });

test("allowed console error passes", async ({ page }) => {
  await page.goto("/console-error.html");
});
