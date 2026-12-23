import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "./routing";

const MESSAGE_FILES = [
  "common",
  "home",
  "philosophy",
  "agents",
  "docs",
  "cli",
  "cli-picture",
  "cli-screens",
  "cli-files",
  "cli-data",
  "cli-terminal",
  "cli-more",
  "blog",
  "community",
  "work",
  "roadmap",
  "errors",
  "merch",
] as const;

async function loadMessages(locale: string) {
  const merged: Record<string, unknown> = {};
  for (const file of MESSAGE_FILES) {
    const part = (await import(`../../messages/${locale}/${file}.json`)).default;
    Object.assign(merged, part);
  }
  return merged;
}

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;

  return {
    locale,
    messages: await loadMessages(locale),
  };
});