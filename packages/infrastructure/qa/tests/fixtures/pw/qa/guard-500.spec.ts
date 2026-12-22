import { test } from "../../../../src/playwright/index.js";

test("http 500 fails the guard", async ({ page }) => {
  const failed = page.waitForResponse((response) => response.url().includes("/fail-500"));
  await page.goto("/server-error.html");
  await failed;
});
