import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";
import { asDecisions, asStandards } from "../core/schema.js";
import type { DecisionsDoc, FileTree, StandardsDoc } from "../core/types.js";
import { CliError } from "../core/errors.js";

export function readText(filePath: string): string {
  return readFileSync(filePath, "utf8");
}

export function writeText(filePath: string, content: string): void {
  mkdirSync(path.dirname(filePath), { recursive: true });
  writeFileSync(filePath, content, "utf8");
}

export function dirExists(dirPath: string): boolean {
  return existsSync(dirPath) && statSync(dirPath).isDirectory();
}

export function isDirEmpty(dirPath: string): boolean {
  if (!existsSync(dirPath)) return true;
  return readdirSync(dirPath).length === 0;
}

export function assertDirWritable(dirPath: string): void {
  if (existsSync(dirPath) && !statSync(dirPath).isDirectory()) {
    throw new CliError("DIR_NOT_EMPTY", `${dirPath} exists and is not a directory`);
  }
  if (!isDirEmpty(dirPath)) {
    throw new CliError("DIR_NOT_EMPTY", `${dirPath} is not empty`);
  }
}

export function writeTree(root: string, tree: FileTree): string[] {
  const written: string[] = [];
  for (const relative of Object.keys(tree).sort()) {
    const content = tree[relative];
    if (content === undefined) continue;
    writeText(path.join(root, relative), content);
    written.push(relative);
  }
  return written;
}

/** Write only the listed relative paths. Used by add so untouched files stay put. */
export function writeFiles(root: string, tree: FileTree, paths: string[]): string[] {
  const written: string[] = [];
  for (const relative of [...paths].sort()) {
    const content = tree[relative];
    if (content === undefined) continue;
    writeText(path.join(root, relative), content);
    written.push(relative);
  }
  return written;
}

function candidateStandardsDirs(fromUrl: string): string[] {
  const here = path.dirname(fileURLToPath(fromUrl));
  return [
    path.resolve(here, "../standards"),
    path.resolve(here, "../../standards"),
    path.resolve(here, "../../../standards"),
    path.resolve(here, "standards"),
  ];
}

export function resolveStandardsDir(fromUrl: string = import.meta.url): string {
  for (const candidate of candidateStandardsDirs(fromUrl)) {
    if (existsSync(path.join(candidate, "decisions.yaml"))) {
      return candidate;
    }
  }
  throw new CliError(
    "ANSWERS_INVALID",
    "Could not find package standards/ directory",
  );
}

export function loadStandards(fromUrl: string = import.meta.url): {
  decisions: DecisionsDoc;
  standards: StandardsDoc;
  standardsDir: string;
} {
  const standardsDir = resolveStandardsDir(fromUrl);
  const decisions = asDecisions(
    parseYaml(readText(path.join(standardsDir, "decisions.yaml"))),
  );
  const standards = asStandards(
    parseYaml(readText(path.join(standardsDir, "erp-standards.yaml"))),
  );
  return { decisions, standards, standardsDir };
}

export function isInteractive(): boolean {
  return Boolean(process.stdin.isTTY && process.stdout.isTTY);
}
