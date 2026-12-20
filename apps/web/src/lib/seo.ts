import type { Metadata } from "next";
import { routing } from "@/i18n/routing";
import { siteConfig } from "@/lib/site-config";

type PageSeo = {
  title: string;
  description: string;
  path?: string;
  type?: "website" | "article";
  publishedTime?: string;
  authors?: string[];
};

type LocalizedSeo = {
  locale: string;
  path?: string;
  title: string;
  description: string;
  type?: "website" | "article";
};

function normalizePath(path: string) {
  return path.replace(/^\//, "").replace(/\/$/, "");
}

export function localePath(locale: string, path: string) {
  const normalized = normalizePath(path);
  return normalized ? `/${locale}/${normalized}` : `/${locale}`;
}

export function absoluteSiteUrl(pathname: string) {
  const base = siteConfig.url.replace(/\/$/, "");
  return `${base}${pathname.startsWith("/") ? pathname : `/${pathname}`}`;
}

export function languageAlternates(path: string): Record<string, string> {
  const languages: Record<string, string> = {
    "x-default": absoluteSiteUrl(localePath(routing.defaultLocale, path)),
  };
  for (const loc of routing.locales) {
    languages[loc] = absoluteSiteUrl(localePath(loc, path));
  }
  return languages;
}

export function mdAlternateUrl(packageSlug: string, docSlug: string) {
  const segments =
    docSlug === "index" ? ["index"] : docSlug.split("/").filter(Boolean);
  return absoluteSiteUrl(`/md/${packageSlug}/${segments.join("/")}`);
}

export function docsPageMetadata({
  locale,
  packageSlug,
  docSlug,
  title,
  description,
}: {
  locale: string;
  packageSlug: string;
  docSlug: string;
  title: string;
  description?: string;
}): Metadata {
  const docPath =
    docSlug === "index"
      ? `docs/${packageSlug}`
      : `docs/${packageSlug}/${docSlug}`;
  const base = localizedMetadata({
    locale,
    path: docPath,
    title,
    description: description ?? title,
  });

  return {
    ...base,
    alternates: {
      ...base.alternates,
      types: {
        "text/markdown": mdAlternateUrl(packageSlug, docSlug),
      },
    },
  };
}

export function localizedMetadata({
  locale,
  path = "",
  title,
  description,
  type = "website",
}: LocalizedSeo): Metadata {
  const canonicalPath = localePath(locale, path);
  const ogLocale = locale === "id" ? "id_ID" : "en_US";

  return {
    title,
    description,
    alternates: {
      canonical: canonicalPath,
      languages: languageAlternates(path),
    },
    openGraph: {
      title,
      description,
      url: absoluteSiteUrl(canonicalPath),
      siteName: siteConfig.name,
      type,
      locale: ogLocale,
      alternateLocale: routing.locales
        .filter((loc) => loc !== locale)
        .map((loc) => (loc === "id" ? "id_ID" : "en_US")),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export function pageMetadata({
  title,
  description,
  path = "",
  type = "website",
  publishedTime,
  authors,
}: PageSeo): Metadata {
  const url = new URL(path.replace(/^\//, ""), siteConfig.url);

  return {
    title,
    description,
    alternates: { canonical: url.pathname },
    openGraph: {
      title,
      description,
      url: url.toString(),
      siteName: siteConfig.name,
      type,
      ...(publishedTime ? { publishedTime } : {}),
      ...(authors ? { authors } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}