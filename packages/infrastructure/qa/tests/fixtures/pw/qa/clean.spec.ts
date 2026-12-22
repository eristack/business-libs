import { expect, test } from "../../../../src/playwright/index.js";

test("clean home page", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Fixture home" })).toBeVisible();
});
