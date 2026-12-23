import { expect, test } from "@eristack/qa/playwright";

test.use({ storageState: { cookies: [], origins: [] } });

test("J1 a signed-out visitor is asked to sign in", { tag: "@J1" }, async ({ page }) => {
  await page.goto("/documents");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.locator('input[type="password"]')).toBeVisible();
});
