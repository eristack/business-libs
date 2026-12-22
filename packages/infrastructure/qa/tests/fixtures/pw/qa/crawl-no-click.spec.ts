import { crawl, test } from "../../../../src/playwright/index.js";

test("crawl never clicks", async ({ page }) => {
  await crawl(page, { start: "/crawl-hub.html", login: "/login.html" });
});
