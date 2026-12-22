import {
  test as base,
  expect,
  type BrowserContext,
  type Page,
} from "@playwright/test";

export type GuardOptions = {
  allow?: RegExp[];
  enabled?: boolean;
};

type GuardIssue = {
  type: "console" | "pageerror" | "response";
  message: string;
  pageUrl: string;
};

function allowed(issue: GuardIssue, allow: RegExp[]): boolean {
  const haystack = `${issue.type} ${issue.message} ${issue.pageUrl}`;
  return allow.some((pattern) => pattern.test(haystack) || pattern.test(issue.message));
}

function formatIssue(issue: GuardIssue): string {
  if (issue.type === "response") {
    return `response ${issue.message} (page ${issue.pageUrl})`;
  }
  if (issue.type === "pageerror") {
    return `pageerror: ${issue.message} (page ${issue.pageUrl})`;
  }
  return `console error: ${issue.message} (page ${issue.pageUrl})`;
}

function watchPage(page: Page, issues: GuardIssue[]): void {
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (text.startsWith("Failed to load resource")) return;
    issues.push({ type: "console", message: text, pageUrl: page.url() });
  });
  page.on("pageerror", (error) => {
    issues.push({
      type: "pageerror",
      message: error.message,
      pageUrl: page.url(),
    });
  });
  page.on("response", (response) => {
    if (response.status() < 500) return;
    issues.push({
      type: "response",
      message: `${response.url()} ${response.status()}`,
      pageUrl: page.url(),
    });
  });
}

function watchContext(context: BrowserContext, issues: GuardIssue[]): void {
  for (const page of context.pages()) watchPage(page, issues);
  context.on("page", (page) => watchPage(page, issues));
}

export const test = base.extend<{
  guard: GuardOptions;
  _qaGuard: void;
}>({
  guard: [{ allow: [], enabled: true }, { option: true }],
  _qaGuard: [
    async ({ context, guard }, use) => {
      const enabled = guard.enabled !== false;
      const issues: GuardIssue[] = [];
      if (enabled) watchContext(context, issues);
      await use();
      if (!enabled) return;
      const allow = guard.allow ?? [];
      const leftover = issues.filter((issue) => !allowed(issue, allow));
      if (leftover.length === 0) return;
      throw new Error(
        `QA guard:\n${leftover.map((issue) => `- ${formatIssue(issue)}`).join("\n")}`,
      );
    },
    { auto: true },
  ],
});

export { expect };
