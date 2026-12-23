import { CliError } from "./errors.js";
import type { Layer, LayerFile, LayerPatch, ResolvedAnswers } from "./types.js";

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

/** A template layer as shipped: its layer.json and every file, before any answer is applied. */
export type LayerSource = {
  id: string;
  manifest: unknown;
  files: LayerFile[];
};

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

/**
 * Apply the answers to a template layer: drop files and patches for other
 * choices, fill in the project name and costing method, and pin versions from
 * the catalog. Pure, so the browser can run it on the same templates.
 */
export function buildLayer(
  source: LayerSource,
  answers: ResolvedAnswers,
  catalog: VersionCatalog,
): Layer {
  const manifest = parseLayerManifest(source.manifest, source.id);
  const files: LayerFile[] = [];
  for (const file of source.files) {
    const path = mapConditionalPath(file.path, answers);
    if (!path) continue;
    let content = interpolate(file.content, answers);
    if (path.endsWith("package.json")) content = applyCatalogToJson(content, catalog);
    files.push({ content, path });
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
