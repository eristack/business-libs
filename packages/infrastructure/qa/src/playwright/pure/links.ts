const SKIP_PROTOCOL = /^(mailto|tel|javascript|data):/i;
const FILE_EXT =
  /\.(pdf|csv|xlsx|xls|zip|rar|7z|docx?|pptx?|png|jpe?g|gif|webp|svg|mp[34]|json|xml|txt)(\?|#|$)/i;

export const DEFAULT_DENY = /logout|signout|sign-out|delete|remove|destroy/i;

export type CrawlLink = {
  href: string;
  download?: boolean;
};

export type FilterLinksOptions = {
  deny?: RegExp;
};

function originOf(url: string): string | undefined {
  try {
    return new URL(url).origin;
  } catch {
    return undefined;
  }
}

/** Resolve, keep same-origin http(s), drop hash/query, apply deny + file skips. */
export function normalizeCrawlHref(
  href: string,
  pageUrl: string,
  options: FilterLinksOptions = {},
): string | null {
  const raw = href.trim();
  if (!raw || raw.startsWith("#") || SKIP_PROTOCOL.test(raw)) return null;

  let resolved: URL;
  try {
    resolved = new URL(raw, pageUrl);
  } catch {
    return null;
  }

  if (resolved.protocol !== "http:" && resolved.protocol !== "https:") return null;

  const pageOrigin = originOf(pageUrl);
  if (!pageOrigin || resolved.origin !== pageOrigin) return null;

  if (FILE_EXT.test(resolved.pathname)) return null;

  const deny = options.deny ?? DEFAULT_DENY;
  if (deny.test(resolved.pathname)) return null;

  resolved.hash = "";
  resolved.search = "";
  return resolved.toString();
}

export function filterCrawlLinks(
  links: CrawlLink[],
  pageUrl: string,
  options: FilterLinksOptions = {},
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const link of links) {
    if (link.download) continue;
    const normalized = normalizeCrawlHref(link.href, pageUrl, options);
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    out.push(normalized);
  }
  return out;
}
