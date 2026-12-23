import { expect, test } from "@eristack/qa/playwright";

test("J3 create document", { tag: "@J3" }, async ({ page }) => {
  await page.goto("/documents/new");
  await page.locator('button[data-locale="en"]').click();
  await page.getByLabel("Customer", { exact: true }).fill("walk-in");
  await page.getByLabel("Currency", { exact: true }).fill("USD");
  await page.getByLabel("Quantity", { exact: true }).fill("2");
  await page.getByLabel("Unit price", { exact: true }).fill("19.99");
  await page.getByRole("button", { name: "Create document" }).click();
  await expect(page.getByText(/^DOC-/)).toBeVisible();

  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await expect(page.getByText("submitted", { exact: true })).toBeVisible();
});
