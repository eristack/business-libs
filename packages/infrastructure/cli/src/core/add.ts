import { normalizeAnswers } from "./answers.js";
import { parseBlueprint, renderBlueprint, toBlueprint } from "./blueprint.js";
import { CliError } from "./errors.js";
import {
  applyHashHeader,
  contentHash,
  ensureTrailingNewline,
  shouldSkipHashHeader,
  stableStringify,
  stripHashHeader,
} from "./hash.js";
import { applyMarkerPatch, markerPatchKey, uniquePatches } from "./markers.js";
import { layersForAnswers } from "./resolve.js";
import type {
  Blueprint,
  DecisionsDoc,
  FileTree,
  Layer,
  ResolvedAnswers,
  StandardsDoc,
} from "./types.js";
import { LAYER_ORDER } from "./types.js";

const FOUNDATION_CAPABILITIES = new Set([
  "archetype",
  "http",
  "express",
  "nest",
  "nestjs",
  "orm",
  "drizzle",
  "prisma",
  "sibling",
  "frontend",
  "react",
  "api-only",
  "buildorder",
  "build-order",
  "backend-first",
  "backseat-first",
  "deploy",
  "node",
  "vercel",
]);

const CAPABILITY_ALIASES: Record<string, string> = {
  "schema-per-tenant": "tenancy",
  "gateway-vercel": "gateway",
  oauth: "oauth-client",
  "api-key": "api-keys",
  "rbac-abac": "abac",
};

export type CapabilityMerge = {
  capability: string;
  answers: ResolvedAnswers;
  alreadyPresent: boolean;
};

export type PlanAddResult = {
  addedLayers: string[];
  answers: ResolvedAnswers;
  blueprint: Blueprint;
  diff: string;
  files: string[];
  layers: string[];
  noop: boolean;
  tree: FileTree;
  warnings: string[];
  writes: FileTree;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function sortLayers(layers: Layer[]): Layer[] {
  const rank = new Map<string, number>(LAYER_ORDER.map((id, index) => [id, index]));
  return [...layers].sort((a, b) => {
    const left = rank.get(a.id) ?? LAYER_ORDER.length;
    const right = rank.get(b.id) ?? LAYER_ORDER.length;
    if (left !== right) return left - right;
    return a.id.localeCompare(b.id);
  });
}

function mergeJsonObject(current: string | undefined, incoming: string): string {
  if (!current) return incoming.endsWith("\n") ? incoming : `${incoming}\n`;
  const left = JSON.parse(stripHashHeader(current).body) as Record<string, unknown>;
  const right = JSON.parse(incoming) as Record<string, unknown>;
  return stableStringify(deepMerge(left, right));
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

function bodyOf(content: string): string {
  return stripHashHeader(content).body;
}

function hashMatches(content: string): boolean {
  const stripped = stripHashHeader(content);
  if (!stripped.hash) return false;
  return contentHash(stripped.body) === stripped.hash;
}

function stampFile(filePath: string, layerId: string, body: string): string {
  if (filePath.endsWith(".json")) {
    const parsed = JSON.parse(body) as unknown;
    return stableStringify(parsed);
  }
  if (shouldSkipHashHeader(filePath)) return ensureTrailingNewline(body);
  return applyHashHeader(filePath, layerId, body);
}

export function rawAnswersFromResolved(answers: ResolvedAnswers): Record<string, unknown> {
  const raw: Record<string, unknown> = {
    archetype: answers.archetype,
    authorization: answers.authorization,
    buildOrder: answers.buildOrder,
    deploy: answers.deploy,
    frontend: answers.frontend,
    gateway: answers.gateway,
    http: answers.http,
    modules: [...answers.modules],
    orm: answers.orm,
    project: { ...answers.project },
    sibling: answers.sibling,
    signIn: [...answers.signIn],
    tenancy: answers.tenancy,
  };
  if (answers.costing) raw.costing = answers.costing;
  if (answers.oauthProviders) raw.oauthProviders = [...answers.oauthProviders];
  if (answers.qa) raw.qa = answers.qa;
  return raw;
}

export function answersFromBlueprint(blueprint: Blueprint): Record<string, unknown> {
  const raw: Record<string, unknown> = {
    archetype: blueprint.answers.archetype,
    authorization: blueprint.answers.authorization,
    buildOrder: blueprint.answers.buildOrder,
    deploy: blueprint.answers.deploy,
    frontend: blueprint.answers.frontend,
    gateway: blueprint.answers.tenancy.gateway,
    http: blueprint.answers.http,
    modules: [...blueprint.answers.modules],
    orm: blueprint.answers.orm.primary,
    project: { ...blueprint.answers.project },
    sibling: blueprint.answers.orm.sibling ?? "none",
    signIn: [...blueprint.answers.signIn],
    tenancy: blueprint.answers.tenancy.mode,
  };
  if (blueprint.answers.costing) raw.costing = blueprint.answers.costing;
  if (blueprint.answers.oauthProviders) {
    raw.oauthProviders = [...blueprint.answers.oauthProviders];
  }
  if (blueprint.answers.qa) raw.qa = blueprint.answers.qa;
  return raw;
}

export function readBlueprintAnswers(
  files: FileTree,
  decisions: DecisionsDoc,
): ResolvedAnswers {
  const raw = files["eristack.json"];
  if (!raw) {
    throw new CliError(
      "ANSWERS_INVALID",
      "eristack.json is missing; run eristack init first",
    );
  }
  let blueprint: Blueprint;
  try {
    blueprint = parseBlueprint(raw);
  } catch {
    throw new CliError("ANSWERS_INVALID", "eristack.json is not valid JSON");
  }
  return normalizeAnswers(answersFromBlueprint(blueprint), decisions, {
    useDefaults: true,
  });
}

function canonicalCapability(raw: string): string {
  const key = raw.trim().toLowerCase();
  return CAPABILITY_ALIASES[key] ?? key;
}

function offeredOption(
  decisions: DecisionsDoc,
  menuId: string,
  value: string,
): boolean {
  const menus = [
    ...decisions.questions,
    ...decisions.followUps,
    ...decisions.questions.flatMap((question) => question.followUps ?? []),
  ];
  const menu = menus.find((item) => item.id === menuId);
  return Boolean(menu?.options.some((option) => option.value === value && option.offered));
}

function applyExtraAnswers(
  raw: Record<string, unknown>,
  extra: unknown,
  current: ResolvedAnswers,
): Record<string, unknown> {
  if (extra === undefined) return raw;
  if (!isRecord(extra)) {
    throw new CliError("ANSWERS_INVALID", "Answers must be a JSON object");
  }
  const foundationKeys = [
    "archetype",
    "http",
    "orm",
    "sibling",
    "frontend",
    "buildOrder",
    "deploy",
  ] as const;
  for (const key of foundationKeys) {
    if (extra[key] === undefined) continue;
    if (extra[key] !== current[key]) {
      throw new CliError(
        "ADD_NOT_ADDITIVE",
        `${key} is a foundation chosen at init and cannot be changed with add`,
      );
    }
  }
  const next = { ...raw };
  if (extra.costing !== undefined) next.costing = extra.costing;
  if (extra.oauthProviders !== undefined) next.oauthProviders = extra.oauthProviders;
  if (extra.gateway !== undefined) next.gateway = extra.gateway;
  if (extra.tenancy !== undefined) next.tenancy = extra.tenancy;
  if (extra.modules !== undefined) next.modules = extra.modules;
  if (extra.signIn !== undefined) next.signIn = extra.signIn;
  if (extra.authorization !== undefined) next.authorization = extra.authorization;
  if (extra.qa !== undefined) next.qa = extra.qa;
  return next;
}

export function mergeCapability(
  current: ResolvedAnswers,
  capabilityRaw: string,
  decisions: DecisionsDoc,
  extraAnswers?: unknown,
  options: { qaLayerExists?: boolean } = {},
): CapabilityMerge {
  const capability = canonicalCapability(capabilityRaw);
  if (!capability) {
    throw new CliError("ANSWERS_INVALID", "add needs a capability");
  }
  if (FOUNDATION_CAPABILITIES.has(capability)) {
    throw new CliError(
      "ADD_NOT_ADDITIVE",
      `${capability} is a foundation chosen at init and cannot be added later`,
    );
  }

  let raw = rawAnswersFromResolved(current);
  raw = applyExtraAnswers(raw, extraAnswers, current);
  let alreadyPresent = false;

  if (capability === "tenancy") {
    alreadyPresent = current.tenancy === "schema-per-tenant";
    raw.tenancy = "schema-per-tenant";
  } else if (capability === "gateway") {
    alreadyPresent = current.gateway === "vercel";
    raw.gateway = "vercel";
    raw.tenancy = "schema-per-tenant";
  } else if (
    capability === "oauth-client" ||
    capability === "magic-link" ||
    capability === "api-keys"
  ) {
    const signIn = new Set(
      Array.isArray(raw.signIn) ? raw.signIn.map(String) : current.signIn,
    );
    alreadyPresent = current.signIn.includes(capability);
    signIn.add(capability);
    raw.signIn = [...signIn];
  } else if (capability === "abac") {
    alreadyPresent = current.authorization === "rbac-abac";
    raw.authorization = "rbac-abac";
  } else if (
    capability === "documents" ||
    capability === "accounting" ||
    capability === "inventory" ||
    capability === "payments" ||
    capability === "messaging" ||
    capability === "files"
  ) {
    if (capability !== "documents" && !offeredOption(decisions, "modules", capability)) {
      throw new CliError("CONSTRAINT_VIOLATED", "not offered in this CLI version");
    }
    const modules = new Set(
      Array.isArray(raw.modules) ? raw.modules.map(String) : current.modules,
    );
    alreadyPresent = current.modules.includes(capability);
    modules.add(capability);
    raw.modules = [...modules];
  } else if (capability === "qa") {
    if (!options.qaLayerExists) {
      throw new CliError(
        "CONSTRAINT_VIOLATED",
        "qa layer is not shipped in this CLI version",
      );
    }
    if (!offeredOption(decisions, "qa", "playwright")) {
      throw new CliError("CONSTRAINT_VIOLATED", "not offered in this CLI version");
    }
    alreadyPresent = current.qa === "playwright";
    raw.qa = "playwright";
  } else {
    throw new CliError("ANSWERS_INVALID", `Unknown capability ${capabilityRaw}`);
  }

  const answers = normalizeAnswers(raw, decisions, { useDefaults: true });
  return { alreadyPresent, answers, capability };
}

function declaredPaths(layers: Layer[]): Set<string> {
  const declared = new Set<string>(["eristack.json"]);
  for (const layer of layers) {
    for (const file of layer.files) declared.add(file.path);
    for (const patch of layer.patches) declared.add(patch.file);
    if (Object.keys(layer.deps).length > 0 || Object.keys(layer.scripts).length > 0) {
      declared.add("package.json");
    }
    if (layer.env.length > 0) declared.add(".env.example");
  }
  return declared;
}

function shippedPaths(layers: Layer[]): Set<string> {
  const shipped = new Set<string>();
  for (const layer of layers) {
    for (const file of layer.files) shipped.add(file.path);
  }
  return shipped;
}

function patchMarkers(layers: Layer[], filePath: string): string[] {
  const markers: string[] = [];
  for (const layer of layers) {
    for (const patch of layer.patches) {
      if (patch.file === filePath) markers.push(patch.marker);
    }
  }
  return markers;
}

function collectConflicts(
  current: FileTree,
  expectedOld: FileTree,
  nextBodies: FileTree,
  layers: Layer[],
  declared: Set<string>,
): string[] {
  const shipped = shippedPaths(layers);
  const conflicts: string[] = [];
  for (const filePath of [...declared].sort()) {
    if (filePath === "eristack.json") continue;
    const existing = current[filePath];
    if (existing === undefined) continue;
    const nextBody = nextBodies[filePath];
    if (nextBody === undefined) continue;
    const currentBody = filePath.endsWith(".json") ? existing : bodyOf(existing);
    if (ensureTrailingNewline(currentBody) === ensureTrailingNewline(nextBody)) {
      continue;
    }
    if (filePath === "package.json" || filePath.endsWith("/package.json")) continue;
    if (hashMatches(existing)) continue;
    if (existing === expectedOld[filePath]) continue;

    const markers = patchMarkers(layers, filePath);
    const replacement = shipped.has(filePath);
    if (!replacement && markers.length > 0) {
      const body = bodyOf(existing);
      if (markers.every((marker) => body.includes(marker))) continue;
    }
    conflicts.push(filePath);
  }
  return conflicts;
}

function unifiedDiff(filePath: string, before: string | undefined, after: string): string {
  if (before === after) return "";
  const lines = [`--- a/${filePath}`, `+++ b/${filePath}`];
  if (before === undefined) {
    lines.push("@@ -0,0 +1 @@");
    for (const line of after.replace(/\n$/, "").split("\n")) {
      lines.push(`+${line}`);
    }
    return `${lines.join("\n")}\n`;
  }
  const left = before.replace(/\n$/, "").split("\n");
  const right = after.replace(/\n$/, "").split("\n");
  lines.push(`@@ -1,${left.length} +1,${right.length} @@`);
  for (const line of left) lines.push(`-${line}`);
  for (const line of right) lines.push(`+${line}`);
  return `${lines.join("\n")}\n`;
}

export function formatAddDiff(current: FileTree, writes: FileTree): string {
  const chunks: string[] = [];
  for (const filePath of Object.keys(writes).sort()) {
    const after = writes[filePath];
    if (after === undefined) continue;
    chunks.push(unifiedDiff(filePath, current[filePath], after));
  }
  return chunks.join("");
}

/**
 * Overlay new layers onto an existing generated tree. Computes every write in
 * memory. Throws ADD_CONFLICT before returning when a declared file cannot
 * absorb the change.
 *
 * `installedLayers` are the layers the app already has, loaded for the new
 * answers. A new layer can ship its own version of a file (tenancy ships
 * `apps/api/src/app.ts`); the installed layers' patches go onto that version
 * again, so the app keeps their routes and guards.
 */
export function planAddOverlay(input: {
  currentFiles: FileTree;
  expectedOld: FileTree;
  installedLayers: Layer[];
  newLayers: Layer[];
  resolvedAnswers: ResolvedAnswers;
  standards: StandardsDoc;
  warnings: string[];
}): PlanAddResult {
  const ordered = sortLayers(input.newLayers);
  const declared = declaredPaths(ordered);
  const work: FileTree = {};
  const owners: Record<string, string> = {};

  for (const [filePath, content] of Object.entries(input.currentFiles)) {
    work[filePath] = filePath.endsWith(".json") ? content : bodyOf(content);
    const stripped = stripHashHeader(content);
    if (stripped.layerId) owners[filePath] = stripped.layerId;
  }

  for (const layer of ordered) {
    for (const file of layer.files) {
      const incoming = ensureTrailingNewline(file.content);
      work[file.path] = file.path.endsWith(".json")
        ? mergeJsonObject(work[file.path], incoming)
        : incoming;
      owners[file.path] = layer.id;
    }
  }

  const replaced = new Set(
    ordered.flatMap((layer) =>
      layer.files.map((file) => file.path).filter((path) => !path.endsWith(".json")),
    ),
  );
  const addedIds = new Set(ordered.map((layer) => layer.id));
  const installed = input.installedLayers.filter((layer) => !addedIds.has(layer.id));
  const inPlace = new Set(
    installed
      .flatMap((layer) => layer.patches)
      .filter((patch) => !replaced.has(patch.file))
      .map(markerPatchKey),
  );
  const patches = uniquePatches(
    sortLayers([...installed, ...ordered]).flatMap((layer) =>
      layer.patches
        .filter((patch) => addedIds.has(layer.id) || replaced.has(patch.file))
        .map((patch) => ({ ...patch, layerId: layer.id })),
    ),
  ).filter((patch) => !inPlace.has(markerPatchKey(patch)));

  for (const patch of patches) {
    const current = work[patch.file];
    if (current === undefined) {
      throw new CliError("ADD_CONFLICT", `Patch target ${patch.file} is missing`);
    }
    try {
      work[patch.file] = applyMarkerPatch(current, patch);
    } catch (error) {
      throw new CliError(
        "ADD_CONFLICT",
        error instanceof Error ? error.message : String(error),
      );
    }
    owners[patch.file] = owners[patch.file] ?? patch.layerId;
  }

  for (const layer of ordered) {
    if (Object.keys(layer.deps).length > 0 || Object.keys(layer.scripts).length > 0) {
      const current = work["package.json"];
      if (current) {
        const parsed = JSON.parse(bodyOf(current)) as {
          dependencies?: Record<string, string>;
          scripts?: Record<string, string>;
        };
        parsed.dependencies = { ...(parsed.dependencies ?? {}), ...layer.deps };
        parsed.scripts = { ...(parsed.scripts ?? {}), ...layer.scripts };
        work["package.json"] = stableStringify(parsed);
      }
    }
    if (layer.env.length > 0) {
      const envPath = ".env.example";
      const existing = work[envPath] ?? "";
      const lines = new Set(
        existing
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean),
      );
      for (const key of [...layer.env].sort()) {
        lines.add(`${key}=`);
      }
      work[envPath] = `${[...lines].sort().join("\n")}\n`;
      owners[envPath] = owners[envPath] ?? layer.id;
    }
  }

  const layers = layersForAnswers(input.resolvedAnswers);
  const blueprint = toBlueprint(input.resolvedAnswers, input.standards, layers);
  work["eristack.json"] = renderBlueprint(blueprint);
  owners["eristack.json"] = "base";

  const conflicts = collectConflicts(
    input.currentFiles,
    input.expectedOld,
    work,
    ordered,
    declared,
  );
  if (conflicts.length > 0) {
    throw new CliError(
      "ADD_CONFLICT",
      `Cannot add onto edited files: ${conflicts.join(", ")}`,
    );
  }

  const writes: FileTree = {};
  const tree: FileTree = { ...input.currentFiles };
  for (const filePath of [...declared].sort()) {
    const body = work[filePath];
    if (body === undefined) continue;
    const stamped = stampFile(filePath, owners[filePath] ?? "base", body);
    tree[filePath] = stamped;
    if (input.currentFiles[filePath] !== stamped) {
      writes[filePath] = stamped;
    }
  }

  return {
    addedLayers: ordered.map((layer) => layer.id),
    answers: input.resolvedAnswers,
    blueprint,
    diff: formatAddDiff(input.currentFiles, writes),
    files: Object.keys(writes).sort(),
    layers,
    noop: Object.keys(writes).length === 0,
    tree,
    warnings: input.warnings,
    writes,
  };
}
