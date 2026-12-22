import { describe, expect, it } from "vitest";
import {
  filterCrawlLinks,
  normalizeCrawlHref,
} from "../../src/playwright/pure/links.js";

const page = "http://127.0.0.1:4177/index.html";

describe("normalizeCrawlHref", () => {
  it("resolves relative hrefs on the same origin and strips hash and query", () => {
    expect(normalizeCrawlHref("/about.html#team", page)).toBe(
      "http://127.0.0.1:4177/about.html",
    );
    expect(normalizeCrawlHref("/about.html?tab=team", page)).toBe(
      "http://127.0.0.1:4177/about.html",
    );
  });

  it("drops off-origin, mailto, tel, hash-only, and file downloads", () => {
    expect(normalizeCrawlHref("https://example.com/offsite", page)).toBeNull();
    expect(normalizeCrawlHref("mailto:qa@example.test", page)).toBeNull();
    expect(normalizeCrawlHref("tel:+15555550100", page)).toBeNull();
    expect(normalizeCrawlHref("#main", page)).toBeNull();
    expect(normalizeCrawlHref("/files/report.pdf", page)).toBeNull();
  });

  it("denies logout and destructive paths case-insensitively", () => {
    expect(normalizeCrawlHref("/logout.html", page)).toBeNull();
    expect(normalizeCrawlHref("/Sign-Out", page)).toBeNull();
    expect(normalizeCrawlHref("/items/delete/1", page)).toBeNull();
  });
});

describe("filterCrawlLinks", () => {
  it("skips download links and deduplicates", () => {
    expect(
      filterCrawlLinks(
        [
          { href: "/about.html" },
          { href: "/about.html#x" },
          { href: "/files/report.pdf", download: true },
          { href: "/form.html" },
        ],
        page,
      ),
    ).toEqual([
      "http://127.0.0.1:4177/about.html",
      "http://127.0.0.1:4177/form.html",
    ]);
  });
});
