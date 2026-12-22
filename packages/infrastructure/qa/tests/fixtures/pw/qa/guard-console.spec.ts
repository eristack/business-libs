import { test } from "../../../../src/playwright/index.js";

test("console error fails the guard", async ({ page }) => {
  await page.goto("/console-error.html");
});
