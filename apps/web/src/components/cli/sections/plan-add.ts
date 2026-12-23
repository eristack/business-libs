import {
  buildLayer,
  compose,
  isCliError,
  mergeCapability,
  planAddOverlay,
  readBlueprintAnswers,
  resolveAnswers,
  type FileTree,
  type Layer,
  type PlanAddResult,
  type ResolvedAnswers,
} from "@eristack/cli";
import type { App, CliSource } from "@/lib/cli/app";
import type { CliRules } from "@/lib/cli/picks";

/** Capabilities `eristack add` accepts. Documents is always present, so it is omitted. */
export const ADD_CAPABILITIES = [
  "tenancy",
  "gateway",
  "oauth-client",
  "magic-link",
  "api-keys",
  "abac",
  "accounting",
  "inventory",
  "payments",
  "messaging",
  "files",
  "qa",
] as const;

export type AddCapability = (typeof ADD_CAPABILITIES)[number];

export const CAPABILITY_LAYER: Record<AddCapability, string> = {
  abac: "abac",
  accounting: "module-accounting",
  "api-keys": "api-keys",
  files: "module-files",
  gateway: "gateway-vercel",
  inventory: "module-inventory",
  "magic-link": "magic-link",
  messaging: "module-messaging",
  "oauth-client": "oauth-client",
  payments: "module-payments",
  qa: "qa",
  tenancy: "tenancy",
};

export type AddPlan =
  | { capability: string; ok: true; planned: PlanAddResult }
  | { capability: string; code: string; ok: false; reason: string };

function layersOf(source: CliSource, ids: string[], answers: ResolvedAnswers): Layer[] {
  return ids
    .filter((id) => source.layers[id])
    .map((id) => buildLayer(source.layers[id]!, answers, source.catalog));
}

function present(answers: ResolvedAnswers, capability: AddCapability): boolean {
  if (capability === "tenancy") return answers.tenancy === "schema-per-tenant";
  if (capability === "gateway") return answers.gateway === "vercel";
  if (capability === "oauth-client" || capability === "magic-link" || capability === "api-keys") {
    return answers.signIn.includes(capability);
  }
  if (capability === "abac") return answers.authorization === "rbac-abac";
  if (capability === "qa") return answers.qa === "playwright";
  return answers.modules.includes(capability);
}

/** Capabilities this app does not already have. */
export function missingCapabilities(app: App): AddCapability[] {
  return ADD_CAPABILITIES.filter((id) => !present(app.result.answers, id));
}

/** The picked capability, or a good first example while nothing is picked. */
export function capabilityToShow(app: App, picked: AddCapability | null): AddCapability | null {
  const missing = missingCapabilities(app);
  if (picked && missing.includes(picked)) return picked;
  return missing.includes("accounting") ? "accounting" : (missing[0] ?? null);
}

export function addCommand(capability: string): string {
  return `pnpm dlx @eristack/cli add ${capability}`;
}

/**
 * Same steps as `planAdd`: merge the capability, resolve, compose the expected
 * old tree, load installed layers for the new answers, then overlay.
 */
export function planAddOnApp(
  app: App,
  source: CliSource,
  rules: CliRules,
  capability: string,
  currentFiles: FileTree = app.files,
): AddPlan {
  try {
    const currentAnswers = readBlueprintAnswers(currentFiles, rules.decisions);
    const merged = mergeCapability(currentAnswers, capability, rules.decisions, undefined, {
      qaLayerExists: Boolean(source.layers.qa),
    });
    if (merged.alreadyPresent) {
      return {
        capability: merged.capability,
        code: "ANSWERS_INVALID",
        ok: false,
        reason: `${merged.capability} is already present`,
      };
    }
    const resolved = resolveAnswers(merged.answers, rules.decisions, rules.standards);
    if (!resolved.ok) {
      return { capability: merged.capability, code: resolved.code, ok: false, reason: resolved.reason };
    }
    const previous = resolveAnswers(currentAnswers, rules.decisions, rules.standards);
    if (!previous.ok) {
      return { capability: merged.capability, code: previous.code, ok: false, reason: previous.reason };
    }
    const addedIds = resolved.layers.filter((id) => !previous.layers.includes(id));
    if (addedIds.length === 0) {
      return {
        capability: merged.capability,
        code: "ANSWERS_INVALID",
        ok: false,
        reason: `${merged.capability} is already present`,
      };
    }
    const expectedOld = compose({
      blueprint: previous.blueprint,
      layers: layersOf(source, previous.layers, previous.answers),
    });
    const planned = planAddOverlay({
      currentFiles,
      expectedOld,
      installedLayers: layersOf(source, previous.layers, resolved.answers),
      newLayers: layersOf(source, addedIds, resolved.answers),
      resolvedAnswers: resolved.answers,
      standards: rules.standards,
      warnings: resolved.warnings,
    });
    return { capability: merged.capability, ok: true, planned };
  } catch (error) {
    if (isCliError(error)) {
      return { capability, code: error.code, ok: false, reason: error.reason };
    }
    return {
      capability,
      code: "ANSWERS_INVALID",
      ok: false,
      reason: error instanceof Error ? error.message : String(error),
    };
  }
}

/** A changed file the visitor can edit. Prefer one the new layer replaces. */
export function fileAddWouldChange(
  current: FileTree,
  planned: PlanAddResult,
  shipped: Set<string>,
): string | null {
  const changed = planned.files.filter((file) => current[file] !== undefined);
  return (
    changed.find((file) => shipped.has(file) && !file.endsWith(".json")) ??
    changed.find((file) => !file.endsWith(".json")) ??
    changed[0] ??
    null
  );
}

export function shippedPaths(layers: Layer[]): Set<string> {
  return new Set(layers.flatMap((layer) => layer.files.map((file) => file.path)));
}

export function withVisitorLine(content: string, line: string, file: string): string {
  const body = content.endsWith("\n") ? content : `${content}\n`;
  if (file.endsWith(".md") || file.endsWith(".html")) return `${body}${line}\n`;
  if (file.endsWith(".yml") || file.endsWith(".yaml") || file.endsWith(".sql") || file.endsWith(".toml")) {
    return `${body}# ${line}\n`;
  }
  if (file.endsWith(".json")) return `${body}`;
  return `${body}// ${line}\n`;
}
