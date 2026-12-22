const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LONG_HEX = /^[0-9a-f]{16,}$/i;
const NUMERIC = /^\d+$/;

function shapeSegment(segment: string): string {
  if (!segment) return segment;
  const decoded = decodeURIComponent(segment);
  const stem = decoded.replace(/\.[a-z0-9]+$/i, "");
  if (NUMERIC.test(stem) || UUID.test(stem) || LONG_HEX.test(stem)) {
    const ext = decoded.slice(stem.length);
    return `:id${ext}`;
  }
  return segment;
}

/** Replace numeric, UUID and long-hex path segments with `:id`. */
export function routeShape(urlOrPath: string): string {
  let pathname = urlOrPath;
  try {
    pathname = new URL(urlOrPath, "http://qa.local").pathname;
  } catch {
    pathname = urlOrPath.split("?")[0]?.split("#")[0] ?? urlOrPath;
  }
  const shaped = pathname
    .split("/")
    .map((segment) => shapeSegment(segment))
    .join("/");
  return shaped === "" ? "/" : shaped;
}
