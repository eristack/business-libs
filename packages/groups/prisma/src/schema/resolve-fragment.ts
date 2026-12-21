import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { PrismaFragmentProvider } from "./provider.js";

const requireFromHere = createRequire(import.meta.url);

export type ResolveFragmentOptions = {
  fromDir?: string;
  provider?: PrismaFragmentProvider;
};

function createResolver(fromDir?: string) {
  return fromDir
    ? createRequire(path.join(fromDir, "package.json"))
    : requireFromHere;
}

function resolveSpecifier(req: NodeRequire, specifier: string): string {
  const resolved = req.resolve(specifier);
  return fileURLToPath(resolved.startsWith("file:") ? resolved : `file://${resolved}`);
}

function isModuleNotFound(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as NodeJS.ErrnoException).code === "MODULE_NOT_FOUND"
  );
}

/** Map `.../schema.prisma` → `.../schema.<provider>.prisma` when provider is set. */
export function providerFragmentSpecifier(
  specifier: string,
  provider: PrismaFragmentProvider,
): string | null {
  const suffix = "/schema.prisma";
  if (!specifier.endsWith(suffix)) {
    return null;
  }
  return `${specifier.slice(0, -suffix.length)}/schema.${provider}.prisma`;
}

/**
 * Resolve a fragment path. Absolute paths pass through; package specifiers like
 * `@eristack/runtime/epoch/prisma/schema.prisma` resolve via Node exports.
 * With `provider`, `.../schema.prisma` tries `.../schema.<provider>.prisma` first,
 * then falls back to the original specifier when the variant is not exported.
 */
export function resolveFragment(specifier: string, options: ResolveFragmentOptions = {}): string {
  const trimmed = specifier.trim();
  if (!trimmed) {
    throw new Error("resolveFragment: empty specifier");
  }
  if (path.isAbsolute(trimmed)) {
    return trimmed;
  }

  const req = createResolver(options.fromDir);
  const candidates: string[] = [];
  if (options.provider) {
    const variant = providerFragmentSpecifier(trimmed, options.provider);
    if (variant) {
      candidates.push(variant);
    }
  }
  if (!candidates.includes(trimmed)) {
    candidates.push(trimmed);
  }

  let lastError: unknown;
  for (const candidate of candidates) {
    try {
      return resolveSpecifier(req, candidate);
    } catch (error) {
      lastError = error;
      if (!isModuleNotFound(error)) {
        throw error;
      }
    }
  }
  throw lastError;
}