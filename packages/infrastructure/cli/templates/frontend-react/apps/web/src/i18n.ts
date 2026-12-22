import en from "../../../locales/en.json";
import id from "../../../locales/id.json";

export type AppLocale = "en" | "id";

const catalogs: Record<AppLocale, Record<string, string>> = { en, id };

const STORAGE_KEY = "erp.locale";

export function readLocale(): AppLocale {
  const stored = globalThis.localStorage?.getItem(STORAGE_KEY);
  return stored === "en" ? "en" : "id";
}

export function writeLocale(locale: AppLocale): void {
  globalThis.localStorage?.setItem(STORAGE_KEY, locale);
}

export function localeTag(locale: AppLocale): string {
  return locale === "id" ? "id-ID" : "en-US";
}

export function t(locale: AppLocale, key: string): string {
  return catalogs[locale][key] ?? catalogs.en[key] ?? key;
}
