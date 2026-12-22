import { crawl, test } from "../../../../src/playwright/index.js";

test("crawl reports multiple soft failures", async ({ page }) => {
  await crawl(page, { start: "/crawl-soft.html", login: "/login.html" });
});
