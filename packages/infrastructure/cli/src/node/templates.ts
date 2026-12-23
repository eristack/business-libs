import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CliError } from "../core/errors.js";
import { buildLayer, type LayerSource, type VersionCatalog } from "../core/layers.js";
import type { Layer, ResolvedAnswers } from "../core/types.js";

function candidatePackageRoots(fromUrl: string): string[] {
  const here = path.dirname(fileURLToPath(fromUrl));
  return [
    path.resolve(here, ".."),
    path.resolve(here, "../.."),
    path.resolve(here, "../../.."),
    here,
  ];
}

export function resolvePackageRoot(fromUrl: string = import.meta.url): string {
  for (const candidate of candidatePackageRoots(fromUrl)) {
    if (
      existsSync(path.join(candidate, "templates")) &&
      existsSync(path.join(candidate, "catalog.json"))
    ) {
      return candidate;
    }
  }
  throw new CliError(
    "ANSWERS_INVALID",
    "Could not find package templates/ directory",
  );
}

export function resolveTemplatesDir(fromUrl: string = import.meta.url): string {
  return path.join(resolvePackageRoot(fromUrl), "templates");
}

export function loadCatalog(fromUrl: string = import.meta.url): VersionCatalog {
  const catalogPath = path.join(resolvePackageRoot(fromUrl), "catalog.json");
  const parsed = JSON.parse(readFileSync(catalogPath, "utf8")) as VersionCatalog;
  if (!parsed.eristack || !parsed.thirdParty) {
    throw new CliError("ANSWERS_INVALID", "catalog.json is missing eristack or thirdParty");
  }
  return parsed;
}

function walkFiles(dir: string, prefix = ""): string[] {
  const entries = readdirSync(dir).sort();
  const files: string[] = [];
  for (const entry of entries) {
    const absolute = path.join(dir, entry);
    const relative = prefix ? `${prefix}/${entry}` : entry;
    if (statSync(absolute).isDirectory()) {
      files.push(...walkFiles(absolute, relative));
    } else {
      files.push(relative);
    }
  }
  return files;
}

export function templateLayerExists(
  layerId: string,
  fromUrl: string = import.meta.url,
): boolean {
  return existsSync(path.join(resolveTemplatesDir(fromUrl), layerId, "layer.json"));
}

/** Read a template layer from disk, before any answer is applied. */
export function readLayerSource(
  layerId: string,
  fromUrl: string = import.meta.url,
): LayerSource {
  const layerDir = path.join(resolveTemplatesDir(fromUrl), layerId);
  const manifestPath = path.join(layerDir, "layer.json");
  if (!existsSync(manifestPath)) {
    throw new CliError(
      "ANSWERS_INVALID",
      `Missing templates/${layerId}/layer.json`,
    );
  }
  return {
    files: walkFiles(layerDir)
      .filter((relative) => relative !== "layer.json")
      .map((relative) => ({
        content: readFileSync(path.join(layerDir, relative), "utf8"),
        path: relative,
      })),
    id: layerId,
    manifest: JSON.parse(readFileSync(manifestPath, "utf8")) as unknown,
  };
}

export function loadTemplateLayer(
  layerId: string,
  answers: ResolvedAnswers,
  options: { catalog?: VersionCatalog; fromUrl?: string } = {},
): Layer {
  const fromUrl = options.fromUrl ?? import.meta.url;
  const catalog = options.catalog ?? loadCatalog(fromUrl);
  return buildLayer(readLayerSource(layerId, fromUrl), answers, catalog);
}

/**
 * Load on-disk layers for the resolved ids. Layers whose templates are not
 * shipped yet (run 3+) are skipped so run 2 can compose base + documents.
 */
export function loadTemplateLayers(
  layerIds: string[],
  answers: ResolvedAnswers,
  fromUrl: string = import.meta.url,
  options: { requireBase?: boolean } = {},
): Layer[] {
  const catalog = loadCatalog(fromUrl);
  const layers: Layer[] = [];
  for (const layerId of layerIds) {
    if (!templateLayerExists(layerId, fromUrl)) continue;
    layers.push(loadTemplateLayer(layerId, answers, { catalog, fromUrl }));
  }
  const requireBase = options.requireBase !== false;
  if (requireBase && !layers.some((layer) => layer.id === "base")) {
    throw new CliError("ANSWERS_INVALID", "Base template layer is missing");
  }
  return layers;
}
