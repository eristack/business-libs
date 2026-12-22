import fs from "node:fs";
import path from "node:path";
import type { Page } from "@playwright/test";
import { test } from "./guard.js";

export type LoginSetupOptions = {
  path: string;
  user?: string;
  password?: string;
  submit?: string;
  fill?: (page: Page) => Promise<void>;
  storageState?: string;
};

function envValue(name: string): string | undefined {
  const value = process.env[name];
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

async function fillDefault(page: Page, options: LoginSetupOptions): Promise<void> {
  const user = envValue("QA_USER");
  const password = envValue("QA_PASSWORD");
  if (!user || !password) {
    throw new Error("loginSetup requires QA_USER and QA_PASSWORD");
  }

  if (options.user || options.password || options.submit) {
    if (options.user) await page.locator(options.user).fill(user);
    if (options.password) await page.locator(options.password).fill(password);
    const submit = options.submit ?? 'button[type="submit"]';
    await page.locator(submit).click();
    return;
  }

  const form = page
    .locator("form")
    .filter({ has: page.locator('input[type="password"]') })
    .first();
  const email = form.locator('input[type="email"]').first();
  const userField =
    (await email.count()) > 0
      ? email
      : form.locator('input[type="text"], input:not([type])').first();
  await userField.fill(user);
  await form.locator('input[type="password"]').fill(password);
  await form.locator('button[type="submit"]').click();
}

export function loginSetup(options: LoginSetupOptions): void {
  const storageState = options.storageState ?? "qa/.auth/user.json";

  test("login", async ({ page }) => {
    test.skip(!envValue("QA_USER") || !envValue("QA_PASSWORD"), "QA_USER unset");
    await page.goto(options.path);
    if (options.fill) await options.fill(page);
    else await fillDefault(page, options);

    const loginPath = options.path;
    await page.waitForURL((url) => {
      const current = url.pathname;
      return current !== loginPath && !current.endsWith(loginPath);
    });

    fs.mkdirSync(path.dirname(storageState), { recursive: true });
    await page.context().storageState({ path: storageState });
  });
}
