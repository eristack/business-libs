import type { Page, Response } from "@playwright/test";
import { expect, test } from "./guard.js";
import { DEFAULT_DENY, filterCrawlLinks, type CrawlLink } from "./pure/links.js";
import { routeShape } from "./pure/route-shape.js";
import { expectSkeleton } from "./skeleton.js";

const NETWORK_IDLE_MS = 3_000;
const BLANK_TEXT_MIN = 20;
const PAGE_TIMEOUT_MS = 10_000;

export type CrawlOptions = {
  start?: string;
  routes?: string[];
  maxPages?: number;
  perShape?: number;
  deny?: RegExp;
  allow?: RegExp[];
  skeleton?: boolean;
  login?: string;
};

export type CrawlPage = {
  url: string;
  shape: string;
  status: number | null;
};

export type CrawlReport = {
  pages: CrawlPage[];
};

type GuardIssue = {
  type: "console" | "pageerror" | "response";
  message: string;
};

function allowed(issue: GuardIssue, allow: RegExp[]): boolean {
  const haystack = `${issue.type} ${issue.message}`;
  return allow.some((pattern) => pattern.test(haystack) || pattern.test(issue.message));
}

function formatIssue(issue: GuardIssue): string {
  if (issue.type === "response") return `response ${issue.message}`;
  if (issue.type === "pageerror") return `pageerror: ${issue.message}`;
  return `console error: ${issue.message}`;
}

function watchPage(page: Page, issues: GuardIssue[]): void {
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (text.startsWith("Failed to load resource")) return;
    issues.push({ type: "console", message: text });
  });
  page.on("pageerror", (error) => {
    issues.push({ type: "pageerror", message: error.message });
  });
  page.on("response", (response) => {
    if (response.status() < 500) return;
    issues.push({
      type: "response",
      message: `${response.url()} ${response.status()}`,
    });
  });
}

function baseUrlOf(page: Page): string {
  const fromProject = test.info().project.use.baseURL;
  if (fromProject) return fromProject;
  const current = page.url();
  if (current && current !== "about:blank") return current;
  return "http://127.0.0.1";
}

function canonicalUrl(url: string, base: string): string {
  const resolved = new URL(url, base);
  resolved.hash = "";
  resolved.search = "";
  return resolved.toString();
}

function pathnameOf(url: string): string {
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
}

function isLoginPath(pathname: string, login: string): boolean {
  const current = pathname.replace(/\/$/, "") || "/";
  const expected = login.replace(/\/$/, "") || "/";
  return current === expected || current === `${expected}.html`;
}

function slugShape(shape: string): string {
  const trimmed = shape.replace(/^\//, "").replace(/\/$/, "");
  if (!trimmed) return "root";
  return trimmed.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "") || "root";
}

async function readLinks(page: Page): Promise<CrawlLink[]> {
  return await page.$$eval("a[href]", (anchors) =>
    anchors.map((anchor) => {
      const el = anchor as unknown as {
        getAttribute(name: string): string | null;
        hasAttribute(name: string): boolean;
      };
      return {
        href: el.getAttribute("href") ?? "",
        download: el.hasAttribute("download"),
      };
    }),
  );
}

async function settle(page: Page): Promise<void> {
  try {
    await page.waitForLoadState("networkidle", { timeout: NETWORK_IDLE_MS });
  } catch {
    // SPAs render links late; continue after the idle timeout.
  }
}

function softFail(message: string): void {
  expect.soft(false, message).toBe(true);
}

/**
 * Breadth-first visit of same-origin links. Never clicks or submits.
 * Soft-fails per page and attaches `crawl.json`.
 */
export async function crawl(
  page: Page,
  options: CrawlOptions = {},
): Promise<CrawlReport> {
  const maxPages = options.maxPages ?? 100;
  const perShape = options.perShape ?? 1;
  const deny = options.deny ?? DEFAULT_DENY;
  const allow = options.allow ?? [];
  const login = options.login ?? "/login";
  const skeleton = options.skeleton === true;
  const start = options.start ?? "/";

  test.setTimeout(Math.max(test.info().timeout, maxPages * PAGE_TIMEOUT_MS));

  const base = baseUrlOf(page);
  const queue: string[] = [];
  const queued = new Set<string>();
  const enqueue = (url: string) => {
    const canonical = canonicalUrl(url, base);
    if (queued.has(canonical)) return;
    queued.add(canonical);
    queue.push(canonical);
  };

  enqueue(start);
  for (const route of options.routes ?? []) enqueue(route);

  const issues: GuardIssue[] = [];
  watchPage(page, issues);

  const report: CrawlReport = { pages: [] };
  const shapeCounts = new Map<string, number>();
  const info = test.info();

  try {
    while (queue.length > 0 && report.pages.length < maxPages) {
      const url = queue.shift();
      if (!url) break;

      const shape = routeShape(url);
      const seenShape = shapeCounts.get(shape) ?? 0;
      if (seenShape >= perShape) continue;
      shapeCounts.set(shape, seenShape + 1);

      const issueFrom = issues.length;
      let response: Response | null = null;
      try {
        response = await page.goto(url, { waitUntil: "load" });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        softFail(`${shape}: navigation failed: ${message}`);
        report.pages.push({ url, shape, status: null });
        continue;
      }
      await settle(page);

      const landed = page.url();
      const requestedPath = pathnameOf(url);
      const landedPath = pathnameOf(landed);
      if (isLoginPath(landedPath, login) && !isLoginPath(requestedPath, login)) {
        report.pages.push({
          url: landed,
          shape,
          status: response?.status() ?? null,
        });
        throw new Error(`session lost at ${url}`);
      }

      const status = response?.status() ?? null;
      report.pages.push({ url: landed, shape, status });

      if (status !== null && status >= 400) {
        softFail(`${shape}: navigation status ${status}`);
      }

      const text = (await page.locator("body").innerText()).trim();
      if (text.length < BLANK_TEXT_MIN) {
        softFail(`${shape}: blank page`);
      }

      const pageIssues = issues.slice(issueFrom).filter((issue) => !allowed(issue, allow));
      for (const issue of pageIssues) {
        softFail(`${shape}: ${formatIssue(issue)}`);
      }

      if (skeleton) {
        await expectSkeleton(page, `${slugShape(shape)}.aria.txt`);
      }

      const links = filterCrawlLinks(await readLinks(page), page.url(), { deny });
      for (const link of links) enqueue(link);
    }
  } finally {
    await info.attach("crawl.json", {
      body: JSON.stringify(report, null, 2),
      contentType: "application/json",
    });
  }

  return report;
}
