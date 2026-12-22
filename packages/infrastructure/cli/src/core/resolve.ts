import { CliError } from "./errors.js";
import { toBlueprint } from "./blueprint.js";
import type {
  ConflictsRule,
  ConstraintNeed,
  ConstraintWhen,
  DecisionsDoc,
  FollowUp,
  Question,
  RequiresRule,
  ResolveResult,
  ResolvedAnswers,
  StandardsDoc,
} from "./types.js";
import { LAYER_ORDER, PHASE1_NOT_OFFERED } from "./types.js";

const PHASE1_OFFERED = {
  authorization: ["rbac"],
  buildOrder: ["backend-first"],
  deploy: ["node", "vercel"],
  frontend: ["api-only"],
  gateway: ["none"],
  http: ["express"],
  modules: ["documents"],
  orm: ["drizzle"],
  sibling: ["none"],
  signIn: [] as string[],
  tenancy: ["single"],
} as const;

function listIncludes(list: string[], value: string): boolean {
  return list.includes(value);
}

function matchWhen(answers: ResolvedAnswers, when: ConstraintWhen): boolean {
  for (const [key, expected] of Object.entries(when)) {
    if (key === "modulesIncludes") {
      if (typeof expected !== "string" || !listIncludes(answers.modules, expected)) {
        return false;
      }
      continue;
    }
    if (key === "modulesExcludes") {
      if (typeof expected !== "string" || listIncludes(answers.modules, expected)) {
        return false;
      }
      continue;
    }
    if (key === "signInIncludes") {
      if (typeof expected !== "string" || !listIncludes(answers.signIn, expected)) {
        return false;
      }
      continue;
    }
    if (key === "costingPresent") {
      const present = answers.costing !== undefined;
      if (Boolean(expected) !== present) return false;
      continue;
    }
    if (key === "costing") {
      if (expected === "*") {
        if (answers.costing === undefined) return false;
      } else if (answers.costing !== expected) {
        return false;
      }
      continue;
    }
    const actual = (answers as unknown as Record<string, unknown>)[key];
    if (actual !== expected) return false;
  }
  return true;
}

function matchNeed(answers: ResolvedAnswers, need: ConstraintNeed): boolean {
  for (const [key, expected] of Object.entries(need)) {
    if (key === "modulesIncludes") {
      if (typeof expected !== "string" || !listIncludes(answers.modules, expected)) {
        return false;
      }
      continue;
    }
    const actual = (answers as unknown as Record<string, unknown>)[key];
    if (actual !== expected) return false;
  }
  return true;
}

function collectRequires(decisions: DecisionsDoc): RequiresRule[] {
  const rules: RequiresRule[] = [];
  for (const question of decisions.questions) {
    rules.push(...question.requires);
    for (const followUp of question.followUps ?? []) {
      rules.push(...(followUp.requires ?? []));
    }
  }
  for (const followUp of decisions.followUps) {
    rules.push(...(followUp.requires ?? []));
  }
  return rules;
}

function collectConflicts(decisions: DecisionsDoc): ConflictsRule[] {
  const rules: ConflictsRule[] = [];
  for (const question of decisions.questions) {
    rules.push(...question.conflicts);
    for (const followUp of question.followUps ?? []) {
      rules.push(...(followUp.conflicts ?? []));
    }
  }
  for (const followUp of decisions.followUps) {
    rules.push(...(followUp.conflicts ?? []));
  }
  return rules;
}

function followUpTriggered(followUp: FollowUp, answers: ResolvedAnswers): boolean {
  if (!followUp.when) return true;
  return matchWhen(answers, followUp.when);
}

function checkFollowUps(
  decisions: DecisionsDoc,
  answers: ResolvedAnswers,
): string | null {
  const followUps: FollowUp[] = [
    ...decisions.followUps,
    ...decisions.questions.flatMap((question: Question) => question.followUps ?? []),
  ];
  for (const followUp of followUps) {
    const active = followUpTriggered(followUp, answers);
    if (followUp.id === "costing") {
      if (active && answers.costing === undefined) {
        return followUp.requires?.[0]?.reason ?? "Costing method is asked only when inventory is on.";
      }
      if (!active && answers.costing !== undefined) {
        return "Costing method requires inventory.";
      }
    }
    if (followUp.id === "oauthProviders") {
      if (active && (!answers.oauthProviders || answers.oauthProviders.length === 0)) {
        return "OAuth providers are required when oauth-client is selected.";
      }
      if (!active && answers.oauthProviders && answers.oauthProviders.length > 0) {
        return "oauthProviders requires signIn oauth-client.";
      }
    }
  }
  return null;
}

function checkConstraints(
  decisions: DecisionsDoc,
  answers: ResolvedAnswers,
): string | null {
  for (const rule of collectConflicts(decisions)) {
    if (matchWhen(answers, rule.when)) return rule.reason;
  }
  for (const rule of collectRequires(decisions)) {
    if (!matchWhen(answers, rule.when)) continue;
    if (rule.need && !matchNeed(answers, rule.need)) return rule.reason;
    if (rule.needFollowUp === "costing" && answers.costing === undefined) {
      return rule.reason;
    }
  }
  return checkFollowUps(decisions, answers);
}

function offeredViolation(answers: ResolvedAnswers): string | null {
  if (!PHASE1_OFFERED.http.includes(answers.http as "express")) {
    return PHASE1_NOT_OFFERED;
  }
  if (!PHASE1_OFFERED.orm.includes(answers.orm as "drizzle")) {
    return PHASE1_NOT_OFFERED;
  }
  if (!PHASE1_OFFERED.sibling.includes(answers.sibling as "none")) {
    return PHASE1_NOT_OFFERED;
  }
  if (!PHASE1_OFFERED.tenancy.includes(answers.tenancy as "single")) {
    return PHASE1_NOT_OFFERED;
  }
  if (!PHASE1_OFFERED.gateway.includes(answers.gateway as "none")) {
    return PHASE1_NOT_OFFERED;
  }
  if (!PHASE1_OFFERED.frontend.includes(answers.frontend as "api-only")) {
    return PHASE1_NOT_OFFERED;
  }
  if (!PHASE1_OFFERED.buildOrder.includes(answers.buildOrder as "backend-first")) {
    return PHASE1_NOT_OFFERED;
  }
  if (
    answers.modules.length !== PHASE1_OFFERED.modules.length ||
    answers.modules.some((item, index) => item !== PHASE1_OFFERED.modules[index])
  ) {
    const sorted = [...answers.modules].sort();
    if (sorted.length !== 1 || sorted[0] !== "documents") {
      return PHASE1_NOT_OFFERED;
    }
  }
  if (answers.signIn.length !== 0) return PHASE1_NOT_OFFERED;
  if (!PHASE1_OFFERED.authorization.includes(answers.authorization as "rbac")) {
    return PHASE1_NOT_OFFERED;
  }
  if (!PHASE1_OFFERED.deploy.includes(answers.deploy as "node" | "vercel")) {
    return PHASE1_NOT_OFFERED;
  }
  if (answers.costing !== undefined) return PHASE1_NOT_OFFERED;
  if (answers.oauthProviders && answers.oauthProviders.length > 0) {
    return PHASE1_NOT_OFFERED;
  }
  if (answers.archetype === "inventory-accounting") return PHASE1_NOT_OFFERED;
  return null;
}

export function layersForAnswers(answers: ResolvedAnswers): string[] {
  const layers = new Set<string>(["base"]);
  layers.add(answers.http === "nest" ? "http-nest" : "http-express");
  layers.add(answers.orm === "prisma" ? "orm-prisma" : "orm-drizzle");
  if (answers.sibling === "other") {
    layers.add(answers.orm === "prisma" ? "orm-drizzle-sibling" : "orm-prisma-sibling");
  }
  if (answers.tenancy === "schema-per-tenant") layers.add("tenancy");
  if (answers.gateway === "vercel") layers.add("gateway-vercel");
  if (answers.frontend === "react") layers.add("frontend-react");
  if (answers.buildOrder === "backseat-first") layers.add("backseat");
  for (const moduleId of answers.modules) {
    layers.add(`module-${moduleId}`);
  }
  for (const extra of answers.signIn) {
    layers.add(extra);
  }
  if (answers.authorization === "rbac-abac") layers.add("abac");
  layers.add(answers.deploy === "node" ? "deploy-node" : "deploy-vercel");
  return LAYER_ORDER.filter((id) => layers.has(id));
}

function omittedFor(answers: ResolvedAnswers, layers: string[]): string[] {
  const omitted: string[] = [];
  if (answers.frontend === "api-only") omitted.push("apps/web");
  const candidates = [
    "http-nest",
    "http-express",
    "orm-prisma",
    "orm-drizzle",
    "orm-drizzle-sibling",
    "orm-prisma-sibling",
    "tenancy",
    "gateway-vercel",
    "frontend-react",
  ];
  for (const id of candidates) {
    if (!layers.includes(id)) omitted.push(id);
  }
  return omitted;
}

function packagesFromStandards(standards: StandardsDoc): string[] {
  const set = new Set<string>();
  for (const entry of standards.standards) {
    for (const pkg of entry.packages) set.add(pkg);
  }
  return [...set].sort();
}

function warningsFor(answers: ResolvedAnswers): string[] {
  const warnings: string[] = [];
  if (answers.sibling === "other") {
    const sibling = answers.orm === "prisma" ? "drizzle" : "prisma";
    warnings.push(
      `Primary ORM (${answers.orm}) owns migrations; ${sibling} sibling reads and writes the same tables.`,
    );
  }
  return warnings;
}

export function resolveAnswers(
  answers: ResolvedAnswers,
  decisions: DecisionsDoc,
  standards: StandardsDoc,
): ResolveResult {
  const constraint = checkConstraints(decisions, answers);
  if (constraint) {
    return { ok: false, code: "CONSTRAINT_VIOLATED", reason: constraint };
  }
  const offered = offeredViolation(answers);
  if (offered) {
    return { ok: false, code: "CONSTRAINT_VIOLATED", reason: offered };
  }
  const layers = layersForAnswers(answers);
  const packages = packagesFromStandards(standards);
  const blueprint = toBlueprint(answers, standards, layers);
  return {
    ok: true,
    answers,
    blueprint,
    layers,
    omitted: omittedFor(answers, layers),
    packages,
    standards: standards.standards,
    warnings: warningsFor(answers),
  };
}

export function resolveOrThrow(
  answers: ResolvedAnswers,
  decisions: DecisionsDoc,
  standards: StandardsDoc,
): Extract<ResolveResult, { ok: true }> {
  const result = resolveAnswers(answers, decisions, standards);
  if (!result.ok) {
    throw new CliError(result.code, result.reason);
  }
  return result;
}
