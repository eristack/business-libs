import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { CliError } from "../core/errors.js";
import { stableStringify } from "../core/hash.js";
import type { FileTree } from "../core/types.js";

const DEP_FIELDS = ["dependencies", "devDependencies", "peerDependencies"] as const;

/** Scan `packages/<group>/<pkg>/package.json` for `@eristack/*` names. */
export function scanEristackPackageDirs(repoRoot: string): Map<string, string> {
  const packagesDir = path.join(repoRoot, "packages");
  if (!existsSync(packagesDir) || !statSync(packagesDir).isDirectory()) {
    throw new CliError(
      "ANSWERS_INVALID",
      `--link-workspace repo root has no packages/ directory: ${repoRoot}`,
    );
  }
  const found = new Map<string, string>();
  for (const group of readdirSync(packagesDir).sort()) {
    const groupDir = path.join(packagesDir, group);
    if (!statSync(groupDir).isDirectory()) continue;
    for (const pkg of readdirSync(groupDir).sort()) {
      const pkgDir = path.join(groupDir, pkg);
      const manifestPath = path.join(pkgDir, "package.json");
      if (!existsSync(manifestPath) || !statSync(pkgDir).isDirectory()) continue;
      const parsed = JSON.parse(readFileSync(manifestPath, "utf8")) as {
        name?: string;
      };
      if (typeof parsed.name === "string" && parsed.name.startsWith("@eristack/")) {
        found.set(parsed.name, pkgDir);
      }
    }
  }
  return found;
}

function rewriteDepBlock(
  block: Record<string, string>,
  dirs: Map<string, string>,
): Record<string, string> {
  const next: Record<string, string> = {};
  for (const [name, version] of Object.entries(block)) {
    if (!name.startsWith("@eristack/")) {
      next[name] = version;
      continue;
    }
    const pkgDir = dirs.get(name);
    if (!pkgDir) {
      throw new CliError(
        "ANSWERS_INVALID",
        `--link-workspace could not resolve ${name} under packages/*/*/package.json`,
      );
    }
    next[name] = `link:${pkgDir}`;
  }
  return next;
}

/**
 * Dev/CI-only: rewrite every `@eristack/*` dependency in generated
 * package.json files to `link:<repoRoot>/packages/<group>/<pkg>`.
 */
export function applyWorkspaceLinks(tree: FileTree, repoRoot: string): FileTree {
  const resolvedRoot = path.resolve(repoRoot);
  const dirs = scanEristackPackageDirs(resolvedRoot);
  const next: FileTree = { ...tree };
  for (const filePath of Object.keys(tree).sort()) {
    if (filePath !== "package.json" && !filePath.endsWith("/package.json")) {
      continue;
    }
    const parsed = JSON.parse(tree[filePath] ?? "{}") as Record<string, unknown>;
    for (const field of DEP_FIELDS) {
      const block = parsed[field];
      if (!block || typeof block !== "object" || Array.isArray(block)) continue;
      parsed[field] = rewriteDepBlock(block as Record<string, string>, dirs);
    }
    next[filePath] = stableStringify(parsed);
  }
  return next;
}
