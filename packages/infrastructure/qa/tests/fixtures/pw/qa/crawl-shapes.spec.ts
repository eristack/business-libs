import { crawl, test } from "../../../../src/playwright/index.js";

test("crawl visits one page per shape", async ({ page }) => {
  await crawl(page, { start: "/crawl-hub.html", login: "/login.html" });
});
