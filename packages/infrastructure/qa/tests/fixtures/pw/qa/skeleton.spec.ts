import { expectSkeleton, test } from "../../../../src/playwright/index.js";

test("page skeleton", async ({ page }) => {
  const path = process.env.QA_SKELETON_PAGE || "/variant-a.html";
  await page.goto(path);
  await expectSkeleton(page, "variant.aria.txt");
});
