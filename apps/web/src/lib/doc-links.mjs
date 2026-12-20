/**
 * @typedef {import('./doc-links.types').SiteDataMinimal} SiteDataMinimal
 */

/**
 * @typedef {Object} DocLinkIndex
 * @property {Map<string, Set<string>>} byPackage
 * @property {Set<string>} packageSlugs
 * @property {Map<string, string[]>} packagesByDocSlug
 * @property {Map<string, Set<string>>} folderIndexSlugsByPackage
 */

/**
 * @typedef {{ kind: 'internal', path: string, hash?: string }} InternalDocLink
 * @typedef {{ kind: 'external' }} ExternalDocLink
 * @typedef {{ kind: 'broken', reason: string }} BrokenDocLink
 * @typedef {InternalDocLink | ExternalDocLink | BrokenDocLink} ResolvedDocLink
 */

/**
 * @param {SiteDataMinimal} siteData
 * @returns {DocLinkIndex}
 */
export function buildDocIndex(siteData) {
  /** @type {Map<string, Set<string>>} */
  const byPackage = new Map();
  /** @type {Set<string>} */
  const packageSlugs = new Set();
  /** @type {Map<string, string[]>} */
  const packagesByDocSlug = new Map();
  /** @type {Map<string, Set<string>>} */
  const folderIndexSlugsByPackage = new Map();

  for (const pkg of siteData.packages) {
    if (!pkg?.slug || !Array.isArray(pkg.docPages)) continue;
    packageSlugs.add(pkg.slug);
    const slugSet = new Set(
      pkg.docPages
        .map((page) => page?.slug)
        .filter((slug) => typeof slug === "string" && slug.length > 0),
    );
    byPackage.set(pkg.slug, slugSet);

    const folderIndexes = new Set();
    for (const slug of slugSet) {
      if (slug === "index") continue;
      const prefix = `${slug}/`;
      if ([...slugSet].some((other) => other !== slug && other.startsWith(prefix))) {
        folderIndexes.add(slug);
      }
    }
    folderIndexSlugsByPackage.set(pkg.slug, folderIndexes);

    for (const slug of slugSet) {
      const list = packagesByDocSlug.get(slug) ?? [];
      list.push(pkg.slug);
      packagesByDocSlug.set(slug, list);
    }
  }

  return {
    byPackage,
    packageSlugs,
    packagesByDocSlug,
    folderIndexSlugsByPackage,
  };
}

/**
 * @param {string} slug
 */
function stripTrailingIndex(slug) {
  if (slug === "index") return "index";
  if (slug.endsWith("/index")) return slug.slice(0, -"/index".length) || "index";
  return slug;
}

/**
 * @param {string} slug
 */
function normalizeDocSlug(slug) {
  const trimmed = slug.replace(/^\/+|\/+$/g, "");
  if (!trimmed || trimmed === "index") return "index";
  return stripTrailingIndex(trimmed);
}

/**
 * @param {string} packageSlug
 * @param {string} docSlug
 * @param {DocLinkIndex} index
 */
function currentDocDir(packageSlug, docSlug, index) {
  if (docSlug === "index") return "";
  const folderIndexes =
    index.folderIndexSlugsByPackage.get(packageSlug) ?? new Set();
  if (folderIndexes.has(docSlug)) return docSlug;
  const slash = docSlug.lastIndexOf("/");
  return slash === -1 ? "" : docSlug.slice(0, slash);
}

/**
 * @param {string} hrefPath
 * @param {string} baseDir
 */
function resolveRelativeDocSlug(hrefPath, baseDir) {
  const raw = hrefPath.replace(/^\.\//, "");
  const segments = baseDir ? baseDir.split("/").filter(Boolean) : [];
  for (const part of raw.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") {
      segments.pop();
      continue;
    }
    segments.push(part.replace(/\.md$/i, ""));
  }
  const joined = segments.join("/");
  return normalizeDocSlug(joined);
}

/**
 * @param {string} pkg
 * @param {string} docSlug
 * @param {DocLinkIndex} index
 * @returns {InternalDocLink | BrokenDocLink}
 */
function internalPath(pkg, docSlug, index) {
  const slugSet = index.byPackage.get(pkg);
  const normalized = normalizeDocSlug(docSlug);
  if (!slugSet?.has(normalized)) {
    return { kind: "broken", reason: `unknown doc slug "${normalized}" in ${pkg}` };
  }
  const path =
    normalized === "index" ? `/docs/${pkg}` : `/docs/${pkg}/${normalized}`;
  return { kind: "internal", path };
}

/**
 * @param {string} legacyDocSlug
 * @param {string | undefined} packageSlug
 * @param {DocLinkIndex} index
 * @returns {InternalDocLink | BrokenDocLink}
 */
function resolveLegacyDocSlug(legacyDocSlug, packageSlug, index) {
  const normalized = normalizeDocSlug(legacyDocSlug);
  const matches = index.packagesByDocSlug.get(normalized) ?? [];
  if (matches.length === 0) {
    return { kind: "broken", reason: `no package owns doc slug "${normalized}"` };
  }
  let pkg = matches[0];
  if (matches.length > 1) {
    if (packageSlug && matches.includes(packageSlug)) {
      pkg = packageSlug;
    } else {
      return {
        kind: "broken",
        reason: `ambiguous doc slug "${normalized}" (${matches.join(", ")})`,
      };
    }
  }
  return internalPath(pkg, normalized, index);
}

/**
 * @param {Object} input
 * @param {string} input.href
 * @param {string | undefined} input.packageSlug
 * @param {string | undefined} input.docSlug
 * @param {DocLinkIndex} input.index
 * @returns {ResolvedDocLink}
 */
export function resolveDocLink({ href, packageSlug, docSlug, index }) {
  if (!href || typeof href !== "string") {
    return { kind: "external" };
  }

  let pathPart = href;
  let hash = "";
  const hashIdx = href.indexOf("#");
  if (hashIdx >= 0) {
    hash = href.slice(hashIdx);
    pathPart = href.slice(0, hashIdx);
  }

  if (pathPart === "" && hash) {
    return { kind: "external" };
  }

  const lower = pathPart.toLowerCase();
  if (
    lower.startsWith("http://") ||
    lower.startsWith("https://") ||
    lower.startsWith("mailto:")
  ) {
    return { kind: "external" };
  }

  if (!packageSlug || !docSlug) {
    return { kind: "external" };
  }

  if (pathPart.startsWith("/docs")) {
    const rest = pathPart.replace(/^\/docs\/?/, "");
    if (!rest) {
      const resolved = internalPath(packageSlug, "index", index);
      return attachHash(resolved, hash);
    }

    const segments = rest.split("/").filter(Boolean);
    const first = segments[0];
    const tail = segments.slice(1).join("/");

    if (index.packageSlugs.has(first)) {
      const doc = tail === "" ? "index" : normalizeDocSlug(tail);
      const slugSet = index.byPackage.get(first);
      if (slugSet?.has(doc)) {
        const resolved = internalPath(first, doc, index);
        return attachHash(resolved, hash);
      }
    }

    const legacySlug = segments.join("/");
    const resolved = resolveLegacyDocSlug(legacySlug, packageSlug, index);
    return attachHash(resolved, hash);
  }

  if (pathPart.startsWith("/")) {
    return { kind: "external" };
  }

  const baseDir = currentDocDir(packageSlug, docSlug, index);
  const resolvedSlug = resolveRelativeDocSlug(pathPart, baseDir);
  const resolved = internalPath(packageSlug, resolvedSlug, index);
  return attachHash(resolved, hash);
}

/**
 * @param {InternalDocLink | BrokenDocLink} result
 * @param {string} hash
 * @returns {InternalDocLink | BrokenDocLink}
 */
function attachHash(result, hash) {
  if (result.kind !== "internal" || !hash) return result;
  return { ...result, hash, path: `${result.path}${hash}` };
}

/**
 * @param {ResolvedDocLink} resolved
 * @param {string | undefined} locale
 */
export function localeDocHref(resolved, locale) {
  if (resolved.kind !== "internal" || !locale) return null;
  return `/${locale}${resolved.path}`;
}