import { expect, test } from "@eristack/qa/playwright";

test("J3 create document", { tag: "@J3" }, async ({ page }) => {
  await page.goto("/documents/new");
  await page.locator('button[data-locale="en"]').click();
  await page.getByLabel("Customer", { exact: true }).fill("walk-in");
  await page.getByLabel("Currency", { exact: true }).fill("USD");
  await page.getByLabel("Quantity", { exact: true }).fill("2");
  await page.getByLabel("Unit price", { exact: true }).fill("19.99");
  await page.getByLabel("Line 2 currency", { exact: true }).fill("IDR");
  await page.getByLabel("Line 2 quantity", { exact: true }).fill("1");
  await page.getByLabel("Line 2 unit price", { exact: true }).fill("15000.50");
  await page.getByRole("button", { name: "Create document" }).click();
  await expect(page.getByText(/^DOC-/)).toBeVisible();
  await expect(page.getByText(/IDR/)).toBeVisible();
  const number = await page.getByText(/^DOC-/).first().textContent();
  await page.reload();
  await expect(page.getByText(number ?? /^DOC-/)).toBeVisible();
  await expect(page.getByText(/IDR/)).toBeVisible();
});
