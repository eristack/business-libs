import { expect, test } from "../../../../src/playwright/index.js";

test("storageState reaches the dashboard", async ({ page }) => {
  await page.goto("/dashboard.html");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await expect(page.getByText("Signed in as qa@example.test")).toBeVisible();
});
