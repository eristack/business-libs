import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CliError } from "../core/errors.js";
import type { Layer, LayerFile, LayerPatch, ResolvedAnswers } from "../core/types.js";

export type VersionCatalog = {
  eristack: Record<string, string>;
  thirdParty: Record<string, string>;
};

export type LayerManifest = {
  id: string;
  requires: string[];
  conflicts: string[];
  deps: Record<string, string>;
  scripts: Record<string, string>;
  env: string[];
  patches: LayerPatch[];
};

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

function catalogLookup(catalog: VersionCatalog): Record<string, string> {
  return { ...catalog.thirdParty, ...catalog.eristack };
}

function applyCatalogVersions(
  deps: Record<string, string>,
  catalog: VersionCatalog,
): Record<string, string> {
  const lookup = catalogLookup(catalog);
  const next: Record<string, string> = {};
  for (const [name, version] of Object.entries(deps)) {
    if (version === "catalog:" || version === "catalog") {
      const pinned = lookup[name];
      if (!pinned) {
        throw new CliError(
          "ANSWERS_INVALID",
          `catalog.json has no version for ${name}`,
        );
      }
      next[name] = pinned;
    } else {
      next[name] = version;
    }
  }
  return next;
}

function interpolate(content: string, answers: ResolvedAnswers): string {
  let next = content.replaceAll("{{project.name}}", answers.project.name);
  if (answers.costing) {
    next = next.replaceAll("{{costing}}", answers.costing);
  }
  return next;
}

function applyCatalogToJson(
  content: string,
  catalog: VersionCatalog,
): string {
  const parsed = JSON.parse(content) as Record<string, unknown>;
  for (const field of ["dependencies", "devDependencies", "peerDependencies"]) {
    const block = parsed[field];
    if (!block || typeof block !== "object" || Array.isArray(block)) continue;
    parsed[field] = applyCatalogVersions(
      block as Record<string, string>,
      catalog,
    );
  }
  return `${JSON.stringify(parsed, null, 2)}\n`;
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

function asStringArray(value: unknown, field: string): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new CliError("ANSWERS_INVALID", `layer.json ${field} must be a string array`);
  }
  return value.map(String);
}

function asStringRecord(value: unknown, field: string): Record<string, string> {
  if (value === undefined) return {};
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new CliError("ANSWERS_INVALID", `layer.json ${field} must be an object`);
  }
  const out: Record<string, string> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    if (typeof item !== "string") {
      throw new CliError(
        "ANSWERS_INVALID",
        `layer.json ${field}.${key} must be a string`,
      );
    }
    out[key] = item;
  }
  return out;
}

function asPatches(value: unknown): LayerPatch[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) {
    throw new CliError("ANSWERS_INVALID", "layer.json patches must be an array");
  }
  return value.map((item, index) => {
    if (!item || typeof item !== "object") {
      throw new CliError("ANSWERS_INVALID", `layer.json patches[${index}] is invalid`);
    }
    const patch = item as Record<string, unknown>;
    if (
      typeof patch.file !== "string" ||
      typeof patch.marker !== "string" ||
      typeof patch.insert !== "string"
    ) {
      throw new CliError(
        "ANSWERS_INVALID",
        `layer.json patches[${index}] needs file, marker, insert`,
      );
    }
    const when =
      patch.when && typeof patch.when === "object" && !Array.isArray(patch.when)
        ? Object.fromEntries(
            Object.entries(patch.when as Record<string, unknown>).map(([key, value]) => {
              if (typeof value !== "string") {
                throw new CliError(
                  "ANSWERS_INVALID",
                  `layer.json patches[${index}].when.${key} must be a string`,
                );
              }
              return [key, value];
            }),
          )
        : undefined;
    return { file: patch.file, marker: patch.marker, insert: patch.insert, when };
  });
}

function mapConditionalPath(
  relative: string,
  answers: ResolvedAnswers,
): string | null {
  const rules: Array<[string, boolean]> = [
    ["when-nest/", answers.http === "nest"],
    ["when-express/", answers.http === "express"],
    ["when-prisma/", answers.orm === "prisma"],
    ["when-drizzle/", answers.orm === "drizzle"],
    ["when-tenancy/", answers.tenancy === "schema-per-tenant"],
    ["when-single/", answers.tenancy === "single"],
  ];
  let current = relative;
  let matched = true;
  while (matched) {
    matched = false;
    for (const [prefix, allowed] of rules) {
      if (current === prefix.slice(0, -1) || current.startsWith(prefix)) {
        if (!allowed) return null;
        current = current.slice(prefix.length);
        matched = true;
        break;
      }
    }
  }
  return current;
}

function patchMatches(
  when: Record<string, string> | undefined,
  answers: ResolvedAnswers,
): boolean {
  if (!when) return true;
  const record = answers as unknown as Record<string, unknown>;
  for (const [key, expected] of Object.entries(when)) {
    if (key === "signInIncludes") {
      if (!answers.signIn.includes(expected)) return false;
      continue;
    }
    if (record[key] !== expected) return false;
  }
  return true;
}

export function parseLayerManifest(raw: unknown, expectedId: string): LayerManifest {
  if (!raw || typeof raw !== "object") {
    throw new CliError("ANSWERS_INVALID", `layer.json for ${expectedId} is invalid`);
  }
  const doc = raw as Record<string, unknown>;
  if (typeof doc.id !== "string" || doc.id !== expectedId) {
    throw new CliError(
      "ANSWERS_INVALID",
      `layer.json id must be ${expectedId}`,
    );
  }
  return {
    conflicts: asStringArray(doc.conflicts, "conflicts"),
    deps: asStringRecord(doc.deps, "deps"),
    env: asStringArray(doc.env, "env"),
    id: doc.id,
    patches: asPatches(doc.patches),
    requires: asStringArray(doc.requires, "requires"),
    scripts: asStringRecord(doc.scripts, "scripts"),
  };
}

export function templateLayerExists(
  layerId: string,
  fromUrl: string = import.meta.url,
): boolean {
  return existsSync(path.join(resolveTemplatesDir(fromUrl), layerId, "layer.json"));
}

export function loadTemplateLayer(
  layerId: string,
  answers: ResolvedAnswers,
  options: { catalog?: VersionCatalog; fromUrl?: string } = {},
): Layer {
  const fromUrl = options.fromUrl ?? import.meta.url;
  const catalog = options.catalog ?? loadCatalog(fromUrl);
  const layerDir = path.join(resolveTemplatesDir(fromUrl), layerId);
  const manifestPath = path.join(layerDir, "layer.json");
  if (!existsSync(manifestPath)) {
    throw new CliError(
      "ANSWERS_INVALID",
      `Missing templates/${layerId}/layer.json`,
    );
  }
  const manifest = parseLayerManifest(
    JSON.parse(readFileSync(manifestPath, "utf8")),
    layerId,
  );
  const files: LayerFile[] = [];
  for (const relative of walkFiles(layerDir)) {
    if (relative === "layer.json") continue;
    const mapped = mapConditionalPath(relative, answers);
    if (!mapped) continue;
    let content = interpolate(readFileSync(path.join(layerDir, relative), "utf8"), answers);
    if (mapped.endsWith("package.json")) {
      content = applyCatalogToJson(content, catalog);
    }
    files.push({ content, path: mapped });
  }
  return {
    deps: applyCatalogVersions(manifest.deps, catalog),
    env: manifest.env,
    files,
    id: manifest.id,
    patches: manifest.patches
      .filter((patch) => patchMatches(patch.when, answers))
      .map((patch) => ({
        file: patch.file,
        marker: patch.marker,
        insert: interpolate(patch.insert, answers),
      })),
    scripts: manifest.scripts,
  };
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
