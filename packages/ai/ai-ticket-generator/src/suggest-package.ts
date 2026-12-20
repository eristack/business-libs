const PACKAGE_PREFIX = "packages/";

const STACK_PACKAGE_MAP: Array<{ pattern: RegExp; packageName: string }> = [
  { pattern: /packages\/primitive\/money\//, packageName: "@eristack/primitives/money" },
  { pattern: /packages\/primitive\/timestamp\//, packageName: "@eristack/primitives/timestamp" },
  {
    pattern: /packages\/groups\/business\/src\/doc-number\//,
    packageName: "@eristack/business",
  },
  {
    pattern: /packages\/groups\/business\/src\/qups\//,
    packageName: "@eristack/business",
  },
  {
    pattern: /packages\/groups\/business\/src\/stock-movement\//,
    packageName: "@eristack/business",
  },
  {
    pattern: /packages\/groups\/business\/src\/financial-ledger\//,
    packageName: "@eristack/business",
  },
  {
    pattern: /packages\/groups\/business\/src\/valuations\//,
    packageName: "@eristack/business",
  },
  {
    pattern: /packages\/groups\/business\/src\/hash-chained-ledger\//,
    packageName: "@eristack/business",
  },
  { pattern: /packages\/service\/data-grid\//, packageName: "@eristack/runtime/data-grid" },
  { pattern: /packages\/service\/jwt-auth\//, packageName: "@eristack/access/jwt-auth" },
  { pattern: /packages\/service\/rbac\//, packageName: "@eristack/access/rbac" },
  { pattern: /packages\/service\/abac\//, packageName: "@eristack/access/abac" },
  { pattern: /packages\/service\/pbac\//, packageName: "@eristack/access/pbac" },
  { pattern: /packages\/service\/epoch\//, packageName: "@eristack/runtime/epoch" },
  { pattern: /packages\/infrastructure\/backseat\//, packageName: "@eristack/backseat" },
  { pattern: /packages\/ui\/multitab\//, packageName: "@eristack/ui/multitab" },
];

/** Suggest `@eristack/*` package from a stack trace or file path line. */
export function suggestPackageFromStackTrace(text: string): string | null {
  for (const line of text.split("\n")) {
    const idx = line.indexOf(PACKAGE_PREFIX);
    if (idx === -1) continue;
    const slice = line.slice(idx);
    for (const entry of STACK_PACKAGE_MAP) {
      if (entry.pattern.test(slice)) return entry.packageName;
    }
  }
  return null;
}