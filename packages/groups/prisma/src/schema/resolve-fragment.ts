import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const requireFromHere = createRequire(import.meta.url);

/**
 * Resolve a fragment path. Absolute paths pass through; package specifiers like
 * `@eristack/runtime/epoch/prisma/schema.prisma` resolve via Node exports.
 */
export function resolveFragment(specifier: string, fromDir?: string): string {
  const trimmed = specifier.trim();
  if (!trimmed) {
    throw new Error("resolveFragment: empty specifier");
  }
  if (path.isAbsolute(trimmed)) {
    return trimmed;
  }

  const req = fromDir
    ? createRequire(path.join(fromDir, "package.json"))
    : requireFromHere;

  const resolved = req.resolve(trimmed);
  return fileURLToPath(resolved.startsWith("file:") ? resolved : `file://${resolved}`);
}