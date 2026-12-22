import { spawnSync } from "node:child_process";
import path from "node:path";
import { compose, fileList } from "../core/compose.js";
import { CliError } from "../core/errors.js";
import { resolveOrThrow } from "../core/resolve.js";
import type {
  DecisionsDoc,
  FileTree,
  ResolvedAnswers,
  StandardsDoc,
} from "../core/types.js";
import { assertDirWritable, writeTree } from "./fs.js";
import { applyWorkspaceLinks } from "./link-workspace.js";
import { loadTemplateLayers } from "./templates.js";

export type InitOptions = {
  answers: ResolvedAnswers;
  decisions: DecisionsDoc;
  standards: StandardsDoc;
  targetDir: string;
  dryRun: boolean;
  noGit: boolean;
  noInstall: boolean;
  /** Dev/CI only: rewrite @eristack/* deps to link: paths under this repo root. */
  linkWorkspace?: string;
};

export type InitResult = {
  dir: string;
  files: string[];
  tree: FileTree;
  layers: string[];
  warnings: string[];
};

function runGitInit(targetDir: string): void {
  const result = spawnSync("git", ["init"], {
    cwd: targetDir,
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new CliError(
      "ANSWERS_INVALID",
      result.stderr.trim() || "git init failed",
    );
  }
}

function runInstall(targetDir: string): void {
  const result = spawnSync("pnpm", ["install"], {
    cwd: targetDir,
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new CliError(
      "ANSWERS_INVALID",
      result.stderr.trim() || "pnpm install failed",
    );
  }
}

export function planInit(options: InitOptions): InitResult {
  const resolved = resolveOrThrow(
    options.answers,
    options.decisions,
    options.standards,
  );
  let tree = compose({
    blueprint: resolved.blueprint,
    layers: loadTemplateLayers(resolved.layers, resolved.answers),
  });
  if (options.linkWorkspace) {
    tree = applyWorkspaceLinks(tree, options.linkWorkspace);
  }
  return {
    dir: options.targetDir,
    files: fileList(tree),
    layers: resolved.layers,
    tree,
    warnings: resolved.warnings,
  };
}

export function runInit(options: InitOptions): InitResult {
  const planned = planInit(options);
  if (options.dryRun) return planned;
  assertDirWritable(options.targetDir);
  writeTree(options.targetDir, planned.tree);
  const gitInit = options.answers.project.gitInit && !options.noGit;
  const install = options.answers.project.install && !options.noInstall;
  if (gitInit) runGitInit(options.targetDir);
  if (install) runInstall(options.targetDir);
  return planned;
}

export function resolveTargetDir(cwd: string, dirArg: string | undefined, name: string): string {
  if (dirArg) return path.resolve(cwd, dirArg);
  return path.resolve(cwd, name);
}
