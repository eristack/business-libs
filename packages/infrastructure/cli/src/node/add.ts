import { spawnSync } from "node:child_process";
import path from "node:path";
import {
  mergeCapability,
  planAddOverlay,
  readBlueprintAnswers,
  type PlanAddResult,
} from "../core/add.js";
import { compose } from "../core/compose.js";
import { CliError } from "../core/errors.js";
import { resolveOrThrow } from "../core/resolve.js";
import type { DecisionsDoc, FileTree, StandardsDoc } from "../core/types.js";
import { readAppFiles } from "./doctor.js";
import { writeFiles } from "./fs.js";
import { applyWorkspaceLinks } from "./link-workspace.js";
import {
  loadTemplateLayers,
  templateLayerExists,
} from "./templates.js";

export type AddOptions = {
  capability: string;
  cwd: string;
  decisions: DecisionsDoc;
  dryRun: boolean;
  extraAnswers?: unknown;
  linkWorkspace?: string;
  noInstall: boolean;
  standards: StandardsDoc;
};

export type AddResult = PlanAddResult & {
  capability: string;
  dir: string;
  message: string;
};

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

function inferLinkRoot(files: FileTree): string | undefined {
  for (const [filePath, content] of Object.entries(files)) {
    if (filePath !== "package.json" && !filePath.endsWith("/package.json")) continue;
    const match = /"link:([^"]+)"/.exec(content);
    if (!match?.[1]) continue;
    const linked = match[1];
    const marker = `${path.sep}packages${path.sep}`;
    const index = linked.lastIndexOf(marker);
    if (index > 0) return linked.slice(0, index);
  }
  return undefined;
}

function composeAnswers(
  answers: ReturnType<typeof readBlueprintAnswers>,
  decisions: DecisionsDoc,
  standards: StandardsDoc,
  linkWorkspace: string | undefined,
): FileTree {
  const resolved = resolveOrThrow(answers, decisions, standards);
  let tree = compose({
    blueprint: resolved.blueprint,
    layers: loadTemplateLayers(resolved.layers, resolved.answers),
  });
  if (linkWorkspace) tree = applyWorkspaceLinks(tree, linkWorkspace);
  return tree;
}

export function planAdd(options: AddOptions): AddResult {
  const currentFiles = readAppFiles(options.cwd);
  const currentAnswers = readBlueprintAnswers(currentFiles, options.decisions);
  const merged = mergeCapability(
    currentAnswers,
    options.capability,
    options.decisions,
    options.extraAnswers,
    { qaLayerExists: templateLayerExists("qa") },
  );
  if (merged.alreadyPresent) {
    const resolved = resolveOrThrow(currentAnswers, options.decisions, options.standards);
    return {
      addedLayers: [],
      answers: currentAnswers,
      blueprint: resolved.blueprint,
      capability: merged.capability,
      diff: "",
      dir: options.cwd,
      files: [],
      layers: resolved.layers,
      message: `${merged.capability} is already present`,
      noop: true,
      tree: currentFiles,
      warnings: resolved.warnings,
      writes: {},
    };
  }

  const resolved = resolveOrThrow(merged.answers, options.decisions, options.standards);
  const previous = resolveOrThrow(currentAnswers, options.decisions, options.standards);
  const addedIds = resolved.layers.filter((id) => !previous.layers.includes(id));
  if (addedIds.length === 0) {
    return {
      addedLayers: [],
      answers: merged.answers,
      blueprint: resolved.blueprint,
      capability: merged.capability,
      diff: "",
      dir: options.cwd,
      files: [],
      layers: resolved.layers,
      message: `${merged.capability} is already present`,
      noop: true,
      tree: currentFiles,
      warnings: resolved.warnings,
      writes: {},
    };
  }

  const linkRoot = options.linkWorkspace ?? inferLinkRoot(currentFiles);
  const expectedOld = composeAnswers(
    currentAnswers,
    options.decisions,
    options.standards,
    linkRoot,
  );
  const newLayers = loadTemplateLayers(
    addedIds,
    resolved.answers,
    import.meta.url,
    { requireBase: false },
  );
  if (linkRoot) {
    const linked = applyWorkspaceLinks(
      Object.fromEntries(
        newLayers.flatMap((layer) => layer.files.map((file) => [file.path, file.content])),
      ),
      linkRoot,
    );
    for (const layer of newLayers) {
      layer.files = layer.files.map((file) => ({
        ...file,
        content: linked[file.path] ?? file.content,
      }));
    }
  }

  const planned = planAddOverlay({
    currentFiles,
    expectedOld,
    installedLayers: loadTemplateLayers(previous.layers, resolved.answers),
    newLayers,
    resolvedAnswers: resolved.answers,
    standards: options.standards,
    warnings: resolved.warnings,
  });
  if (linkRoot) {
    const linkedWrites = applyWorkspaceLinks(planned.writes, linkRoot);
    const linkedTree = { ...planned.tree, ...linkedWrites };
    planned.writes = linkedWrites;
    planned.tree = linkedTree;
    planned.files = Object.keys(linkedWrites).sort();
  }

  return {
    ...planned,
    capability: merged.capability,
    dir: options.cwd,
    message: planned.noop
      ? `${merged.capability} is already present`
      : `Added ${merged.capability}`,
  };
}

export function runAdd(options: AddOptions): AddResult {
  const planned = planAdd(options);
  if (options.dryRun || planned.noop) return planned;
  writeFiles(options.cwd, planned.writes, planned.files);
  if (!options.noInstall) runInstall(options.cwd);
  return planned;
}
