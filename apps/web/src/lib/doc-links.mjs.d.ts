import type { SiteDataMinimal } from "./doc-links.types";

export type DocLinkIndex = {
  byPackage: Map<string, Set<string>>;
  packageSlugs: Set<string>;
  packagesByDocSlug: Map<string, string[]>;
  folderIndexSlugsByPackage: Map<string, Set<string>>;
};

export type ResolvedDocLink =
  | { kind: "internal"; path: string; hash?: string }
  | { kind: "external" }
  | { kind: "broken"; reason: string };

export function buildDocIndex(siteData: SiteDataMinimal): DocLinkIndex;

export function resolveDocLink(input: {
  href: string;
  packageSlug: string | undefined;
  docSlug: string | undefined;
  index: DocLinkIndex;
}): ResolvedDocLink;

export function localeDocHref(
  resolved: ResolvedDocLink,
  locale: string | undefined,
): string | null;