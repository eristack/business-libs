const ENCODED_SLASH_OR_BACKSLASH = /%2f|%5c/i;

export type GatewayPathResult =
  | { app: string; rest: string }
  | { redirect: string }
  | "landing"
  | null;

function decodeSegment(segment: string): string | null {
  try {
    return decodeURIComponent(segment);
  } catch {
    return null;
  }
}

export function hasUnsafeGatewayPath(pathname: string): boolean {
  if (pathname.includes("\\") || ENCODED_SLASH_OR_BACKSLASH.test(pathname)) {
    return true;
  }
  if (pathname === "/" || pathname.length === 0) return false;

  const trimmed = pathname.startsWith("/") ? pathname.slice(1) : pathname;
  const slash = trimmed.indexOf("/");
  const first = slash === -1 ? trimmed : trimmed.slice(0, slash);
  if (first.length === 0) return true;

  const decoded = decodeSegment(first);
  if (decoded == null) return true;
  return (
    decoded.includes("/") ||
    decoded.includes("\\") ||
    decoded.includes("..") ||
    decoded.includes("%")
  );
}

export function parseGatewayPath(
  pathname: string,
  apps: Record<string, string>,
): GatewayPathResult {
  if (hasUnsafeGatewayPath(pathname)) return null;
  if (pathname === "/" || pathname === "") return "landing";

  const trimmed = pathname.startsWith("/") ? pathname.slice(1) : pathname;
  const slash = trimmed.indexOf("/");
  const first = slash === -1 ? trimmed : trimmed.slice(0, slash);
  const decoded = decodeSegment(first);
  if (decoded == null || decoded.length === 0) return null;
  if (!Object.prototype.hasOwnProperty.call(apps, decoded)) return null;

  if (slash === -1) return { redirect: `/${decoded}/` };

  const rest = trimmed.slice(slash);
  return { app: decoded, rest: rest.length === 0 ? "/" : rest };
}
