import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import type { FileTree } from "../core/types.js";

const SKIP_DIRS = new Set(["node_modules", ".git", "dist", ".tmp-smoke"]);

const TEXT_EXT = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".json",
  ".md",
  ".yml",
  ".yaml",
  ".toml",
  ".sql",
  ".prisma",
  ".css",
  ".html",
  ".txt",
  ".example",
]);

function isTextFile(filePath: string): boolean {
  const base = path.basename(filePath);
  if (base === ".env" || base.startsWith(".env.") || base === ".gitignore") {
    return true;
  }
  const ext = path.extname(filePath);
  if (TEXT_EXT.has(ext)) return true;
  return !ext;
}

function walk(root: string, prefix: string, files: FileTree): void {
  const dir = prefix ? path.join(root, prefix) : root;
  for (const entry of readdirSync(dir).sort()) {
    if (SKIP_DIRS.has(entry)) continue;
    const relative = prefix ? `${prefix}/${entry}` : entry;
    const absolute = path.join(root, relative);
    const stat = statSync(absolute);
    if (stat.isDirectory()) {
      walk(root, relative, files);
      continue;
    }
    if (!stat.isFile() || !isTextFile(relative)) continue;
    files[relative.replaceAll("\\", "/")] = readFileSync(absolute, "utf8");
  }
}

/** Read a generated app into a virtual file map. Skips node_modules, .git, dist, .tmp-smoke. */
export function readAppFiles(root: string): FileTree {
  const files: FileTree = {};
  walk(root, "", files);
  return files;
}
