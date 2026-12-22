import { crawl, test } from "../../../../src/playwright/index.js";

test("crawl honours maxPages", async ({ page }) => {
  await crawl(page, {
    start: "/crawl-max.html",
    maxPages: 2,
    login: "/login.html",
  });
});
