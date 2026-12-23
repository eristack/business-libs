import { renderBlueprint } from "./blueprint.js";
import { CliError } from "./errors.js";
import {
  applyHashHeader,
  ensureTrailingNewline,
  shouldSkipHashHeader,
  stableStringify,
} from "./hash.js";
import { insertAfterMarker, uniquePatches } from "./markers.js";
import type { Blueprint, FileTree, Layer } from "./types.js";
import { LAYER_ORDER } from "./types.js";

export type ComposeInput = {
  layers: Layer[];
  blueprint: Blueprint;
};

function sortLayers(layers: Layer[]): Layer[] {
  const rank = new Map<string, number>(
    LAYER_ORDER.map((id, index) => [id, index]),
  );
  return [...layers].sort((a, b) => {
    const left = rank.get(a.id) ?? LAYER_ORDER.length;
    const right = rank.get(b.id) ?? LAYER_ORDER.length;
    if (left !== right) return left - right;
    return a.id.localeCompare(b.id);
  });
}

function mergeJsonObject(
  current: string | undefined,
  incoming: string,
): string {
  if (!current) return incoming;
  const left = JSON.parse(current) as Record<string, unknown>;
  const right = JSON.parse(incoming) as Record<string, unknown>;
  return stableStringify(deepMerge(left, right)).replace(/\n$/, "") + "\n";
}

function deepMerge(
  left: Record<string, unknown>,
  right: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...left };
  for (const [key, value] of Object.entries(right)) {
    const existing = out[key];
    if (
      existing &&
      value &&
      typeof existing === "object" &&
      typeof value === "object" &&
      !Array.isArray(existing) &&
      !Array.isArray(value)
    ) {
      out[key] = deepMerge(
        existing as Record<string, unknown>,
        value as Record<string, unknown>,
      );
    } else {
      out[key] = value;
    }
  }
  return out;
}

/** Lines one layer put into a file, 1-based and inclusive, as they are in the final file. */
export type InsertedLines = { layer: string; from: number; to: number };

/** Where a composed file came from. */
export type FileOrigin = {
  /** The layer that ships the file. */
  layer: string;
  /** Other layers that changed it, in the order they were applied. */
  changedBy: string[];
  /** Which lines those layers inserted. Empty for JSON, which is merged and sorted. */
  inserted: InsertedLines[];
};

export type ComposeResult = {
  files: FileTree;
  origins: Record<string, FileOrigin>;
};

/** One file while it is being composed. `owners[i]` is the layer that wrote line i. */
type Draft = { layer: string; changedBy: Set<string>; lines: string[]; owners: string[] };

function draftOf(content: string, layer: string, changedBy = new Set<string>()): Draft {
  const lines = ensureTrailingNewline(content).split("\n");
  return { changedBy, layer, lines, owners: lines.map(() => layer) };
}

function textOf(draft: Draft): string {
  return ensureTrailingNewline(draft.lines.join("\n"));
}

function applyLayerPatches(drafts: Map<string, Draft>, layers: Layer[]): void {
  const patches = uniquePatches(
    layers.flatMap((layer) => layer.patches.map((patch) => ({ ...patch, layer: layer.id }))),
  );
  for (const patch of patches) {
    const draft = drafts.get(patch.file);
    if (!draft) {
      throw new CliError("CONSTRAINT_VIOLATED", `Patch target ${patch.file} is missing`);
    }
    const inserted = insertAfterMarker(draft.lines, patch);
    if (!inserted) continue;
    draft.owners.splice(
      inserted.index,
      0,
      ...Array.from({ length: inserted.count }, () => patch.layer),
    );
    if (patch.layer !== draft.layer) draft.changedBy.add(patch.layer);
  }
}

function applyLayerDeps(drafts: Map<string, Draft>, layer: Layer): void {
  if (Object.keys(layer.deps).length === 0 && Object.keys(layer.scripts).length === 0) return;
  const draft = drafts.get("package.json");
  if (!draft) return;
  const parsed = JSON.parse(textOf(draft)) as {
    dependencies?: Record<string, string>;
    scripts?: Record<string, string>;
  };
  parsed.dependencies = { ...(parsed.dependencies ?? {}), ...layer.deps };
  parsed.scripts = { ...(parsed.scripts ?? {}), ...layer.scripts };
  if (layer.id !== draft.layer) draft.changedBy.add(layer.id);
  drafts.set("package.json", draftOf(stableStringify(parsed), draft.layer, draft.changedBy));
}

const ENV_PATH = ".env.example";

function applyLayerEnv(drafts: Map<string, Draft>, layer: Layer): void {
  if (layer.env.length === 0) return;
  const draft = drafts.get(ENV_PATH) ?? draftOf("", layer.id);
  const owners = new Map<string, string>();
  draft.lines.forEach((line, index) => {
    const text = line.trim();
    if (text && !owners.has(text)) owners.set(text, draft.owners[index] ?? draft.layer);
  });
  for (const key of [...layer.env].sort()) {
    if (owners.has(`${key}=`)) continue;
    owners.set(`${key}=`, layer.id);
    if (layer.id !== draft.layer) draft.changedBy.add(layer.id);
  }
  const lines = [...owners.keys()].sort();
  drafts.set(ENV_PATH, {
    changedBy: draft.changedBy,
    layer: draft.layer,
    lines: [...lines, ""],
    owners: [...lines.map((line) => owners.get(line) ?? draft.layer), draft.layer],
  });
}

function stamp(path: string, draft: Draft): string {
  const body = textOf(draft);
  if (path.endsWith(".json")) return stableStringify(JSON.parse(body) as unknown);
  if (shouldSkipHashHeader(path)) return body;
  return applyHashHeader(path, draft.layer, body);
}

function originOf(path: string, draft: Draft): FileOrigin {
  const inserted: InsertedLines[] = [];
  if (!path.endsWith(".json")) {
    const firstLine = shouldSkipHashHeader(path) ? 1 : 2;
    draft.owners.forEach((layer, index) => {
      if (layer === draft.layer) return;
      const line = index + firstLine;
      const last = inserted.at(-1);
      if (last && last.layer === layer && last.to === line - 1) last.to = line;
      else inserted.push({ from: line, layer, to: line });
    });
  }
  return { changedBy: [...draft.changedBy], inserted, layer: draft.layer };
}

/**
 * Apply layers in fixed order: copy files first, then marker patches, deps,
 * scripts, and env. Output bytes are stable for the same inputs. `origins`
 * says which layer each file and each inserted line came from.
 */
export function composeWithOrigins(input: ComposeInput): ComposeResult {
  const ordered = sortLayers(input.layers);
  const drafts = new Map<string, Draft>();

  for (const layer of ordered) {
    for (const file of layer.files) {
      const content = ensureTrailingNewline(file.content);
      const current = drafts.get(file.path);
      if (current && file.path.endsWith(".json")) {
        const changedBy = new Set([...current.changedBy, layer.id]);
        const merged = mergeJsonObject(textOf(current), content);
        drafts.set(file.path, draftOf(merged, current.layer, changedBy));
      } else {
        drafts.set(file.path, draftOf(content, layer.id));
      }
    }
  }

  applyLayerPatches(drafts, ordered);
  for (const layer of ordered) {
    applyLayerDeps(drafts, layer);
    applyLayerEnv(drafts, layer);
  }
  drafts.set("eristack.json", draftOf(renderBlueprint(input.blueprint), "base"));

  const files: FileTree = {};
  const origins: Record<string, FileOrigin> = {};
  for (const path of [...drafts.keys()].sort()) {
    const draft = drafts.get(path)!;
    files[path] = stamp(path, draft);
    origins[path] = originOf(path, draft);
  }
  return { files, origins };
}

export function compose(input: ComposeInput): FileTree {
  return composeWithOrigins(input).files;
}

export function fileList(tree: FileTree): string[] {
  return Object.keys(tree).sort();
}

export function serializeTree(tree: FileTree): string {
  return stableStringify(tree);
}
