import { expect, test } from "../../../../src/playwright/index.js";

test("http 404 does not fail the guard", async ({ page }) => {
  const missing = page.waitForResponse((response) => response.url().includes("/api/missing"));
  await page.goto("/not-found-fetch.html");
  await missing;
  await expect(page.getByRole("heading", { name: "Missing resource" })).toBeVisible();
});
