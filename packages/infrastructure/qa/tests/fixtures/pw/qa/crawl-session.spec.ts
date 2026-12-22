import { crawl, test } from "../../../../src/playwright/index.js";

test("crawl detects lost session", async ({ page }) => {
  await crawl(page, { start: "/session-lost.html", login: "/login.html" });
});
