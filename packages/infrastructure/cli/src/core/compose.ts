import { renderBlueprint } from "./blueprint.js";
import {
  applyHashHeader,
  ensureTrailingNewline,
  shouldSkipHashHeader,
  stableStringify,
} from "./hash.js";
import { applyMarkerPatches } from "./markers.js";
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

function applyLayerDeps(files: FileTree, layer: Layer): FileTree {
  if (Object.keys(layer.deps).length === 0 && Object.keys(layer.scripts).length === 0) {
    return files;
  }
  const current = files["package.json"];
  if (!current) return files;
  const parsed = JSON.parse(current) as {
    dependencies?: Record<string, string>;
    scripts?: Record<string, string>;
  };
  parsed.dependencies = { ...(parsed.dependencies ?? {}), ...layer.deps };
  parsed.scripts = { ...(parsed.scripts ?? {}), ...layer.scripts };
  return { ...files, "package.json": stableStringify(parsed) };
}

function stampHeaders(files: FileTree, owners: Record<string, string>): FileTree {
  const stamped: FileTree = {};
  for (const path of Object.keys(files).sort()) {
    const body = files[path] ?? "";
    const layerId = owners[path] ?? "base";
    if (path.endsWith(".json")) {
      const parsed = JSON.parse(body) as unknown;
      stamped[path] = stableStringify(parsed);
    } else if (shouldSkipHashHeader(path)) {
      stamped[path] = ensureTrailingNewline(body);
    } else {
      stamped[path] = applyHashHeader(path, layerId, body);
    }
  }
  return stamped;
}

/**
 * Apply layers in fixed order: copy files first, then marker patches, deps,
 * scripts, and env. Output bytes are stable for the same inputs.
 */
export function compose(input: ComposeInput): FileTree {
  const ordered = sortLayers(input.layers);
  let files: FileTree = {};
  const owners: Record<string, string> = {};

  for (const layer of ordered) {
    for (const file of layer.files) {
      const nextContent = file.path.endsWith(".json")
        ? mergeJsonObject(files[file.path], ensureTrailingNewline(file.content))
        : ensureTrailingNewline(file.content);
      files[file.path] = nextContent;
      owners[file.path] = layer.id;
    }
  }

  const patches = ordered.flatMap((layer) => layer.patches);
  files = applyMarkerPatches(files, patches);

  for (const layer of ordered) {
    files = applyLayerDeps(files, layer);
    if (layer.env.length > 0) {
      const envPath = ".env.example";
      const existing = files[envPath] ?? "";
      const lines = new Set(
        existing
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean),
      );
      for (const key of [...layer.env].sort()) {
        lines.add(`${key}=`);
      }
      files[envPath] = `${[...lines].sort().join("\n")}\n`;
      owners[envPath] = owners[envPath] ?? layer.id;
    }
  }

  files["eristack.json"] = renderBlueprint(input.blueprint);
  owners["eristack.json"] = "base";

  return stampHeaders(files, owners);
}

export function fileList(tree: FileTree): string[] {
  return Object.keys(tree).sort();
}

export function serializeTree(tree: FileTree): string {
  return stableStringify(tree);
}
