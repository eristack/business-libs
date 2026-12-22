import {
  cliData,
  cliMenus,
  type CliConflictsRule,
  type CliFollowUp,
  type CliOption,
  type CliQuestion,
  type CliRequiresRule,
} from "@/lib/cli-data";

export type CliProject = {
  name: string;
  scope: string | null;
  extraLocales: string[];
  gitInit: boolean;
  install: boolean;
};

export type CliAnswers = {
  archetype: string;
  http: string;
  orm: string;
  sibling: string;
  tenancy: string;
  gateway: string;
  frontend: string;
  buildOrder: string;
  modules: string[];
  signIn: string[];
  authorization: string;
  deploy: string;
  project: CliProject;
  costing?: string;
  oauthProviders?: string[];
};

export type CliPlan = {
  ok: boolean;
  reason?: string;
  layers: string[];
  omitted: string[];
  warnings: string[];
};

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string")
    ? [...value]
    : [];
}

function questionDefault(id: string): unknown {
  return cliData.questions.find((question) => question.id === id)?.default;
}

export function defaultAnswers(): CliAnswers {
  const projectQuestion = cliData.questions.find((question) => question.id === "project");
  const fieldDefault = (id: string, fallback: unknown) =>
    projectQuestion?.fields?.find((field) => field.id === id)?.default ?? fallback;

  return {
    archetype: String(questionDefault("archetype") ?? "document-erp"),
    http: String(questionDefault("http") ?? "express"),
    orm: String(questionDefault("orm") ?? "drizzle"),
    sibling: String(questionDefault("sibling") ?? "none"),
    tenancy: String(questionDefault("tenancy") ?? "single"),
    gateway: String(questionDefault("gateway") ?? "none"),
    frontend: String(questionDefault("frontend") ?? "api-only"),
    buildOrder: String(questionDefault("buildOrder") ?? "backend-first"),
    modules: asStringArray(questionDefault("modules")),
    signIn: asStringArray(questionDefault("signIn")),
    authorization: String(questionDefault("authorization") ?? "rbac"),
    deploy: String(questionDefault("deploy") ?? "vercel"),
    project: {
      name: "my-erp",
      scope: (fieldDefault("scope", null) as string | null) ?? null,
      extraLocales: asStringArray(fieldDefault("extraLocales", [])),
      gitInit: fieldDefault("gitInit", true) !== false,
      install: fieldDefault("install", true) !== false,
    },
  };
}

function listIncludes(list: string[] | undefined, value: string): boolean {
  return Array.isArray(list) && list.includes(value);
}

function matchWhen(
  answers: CliAnswers,
  when: Record<string, string | boolean>,
): boolean {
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

function matchNeed(
  answers: CliAnswers,
  need: Record<string, string | boolean>,
): boolean {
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

function collectRequires(): CliRequiresRule[] {
  const rules: CliRequiresRule[] = [];
  for (const menu of cliMenus()) {
    rules.push(...(menu.requires ?? []));
  }
  return rules;
}

function collectConflicts(): CliConflictsRule[] {
  const rules: CliConflictsRule[] = [];
  for (const menu of cliMenus()) {
    rules.push(...(menu.conflicts ?? []));
  }
  return rules;
}

function followUps(): CliFollowUp[] {
  return [
    ...cliData.followUps,
    ...cliData.questions.flatMap((question) => question.followUps ?? []),
  ];
}

function followUpActive(followUp: CliFollowUp, answers: CliAnswers): boolean {
  if (!followUp.when) return true;
  return matchWhen(answers, followUp.when);
}

function optionOffered(options: CliOption[], value: string): boolean {
  return options.some((option) => option.value === value && option.offered);
}

function chosenValues(answers: CliAnswers, id: string): string[] {
  if (id === "project") return ["prompt"];
  const value = (answers as unknown as Record<string, unknown>)[id];
  if (typeof value === "string") return [value];
  if (Array.isArray(value) && value.every((item) => typeof item === "string")) {
    return value;
  }
  return [];
}

export function constraintReason(answers: CliAnswers): string | null {
  for (const rule of collectConflicts()) {
    if (matchWhen(answers, rule.when)) return rule.reason;
  }
  for (const rule of collectRequires()) {
    if (!matchWhen(answers, rule.when)) continue;
    if (rule.need && !matchNeed(answers, rule.need)) return rule.reason;
    if (rule.needFollowUp === "costing" && answers.costing === undefined) {
      return rule.reason;
    }
  }
  for (const followUp of followUps()) {
    const active = followUpActive(followUp, answers);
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
  for (const menu of cliMenus()) {
    for (const value of chosenValues(answers, menu.id)) {
      if (!optionOffered(menu.options, value)) return cliData.notOfferedReason;
    }
  }
  if (!answers.project.name.trim()) return "Project name is required.";
  return null;
}

export function layersForAnswers(answers: CliAnswers): string[] {
  const layers = new Set<string>(["base"]);
  layers.add(answers.http === "nest" ? "http-nest" : "http-express");
  layers.add(answers.orm === "prisma" ? "orm-prisma" : "orm-drizzle");
  if (answers.sibling === "other") {
    layers.add(answers.orm === "prisma" ? "orm-drizzle-sibling" : "orm-prisma-sibling");
  }
  if (answers.tenancy === "schema-per-tenant") layers.add("tenancy");
  if (answers.gateway === "vercel") layers.add("gateway-vercel");
  if (answers.frontend === "react") layers.add("frontend-react");
  if (answers.buildOrder === "backseat-first") layers.add("buildorder-backseat-first");
  for (const moduleId of answers.modules) {
    layers.add(`module-${moduleId}`);
  }
  for (const extra of answers.signIn) {
    layers.add(extra);
  }
  if (answers.authorization === "rbac-abac") layers.add("abac");
  layers.add(answers.deploy === "node" ? "deploy-node" : "deploy-vercel");
  return cliData.layerOrder.filter((id) => layers.has(id));
}

function omittedFor(answers: CliAnswers, layers: string[]): string[] {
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

function warningsFor(answers: CliAnswers): string[] {
  const warnings: string[] = [];
  if (answers.sibling === "other") {
    const sibling = answers.orm === "prisma" ? "drizzle" : "prisma";
    warnings.push(
      `Primary ORM (${answers.orm}) owns migrations; ${sibling} sibling reads and writes the same tables.`,
    );
  }
  return warnings;
}

export function planAnswers(answers: CliAnswers): CliPlan {
  const reason = constraintReason(answers);
  const layers = layersForAnswers(answers);
  return {
    ok: reason === null,
    reason: reason ?? undefined,
    layers,
    omitted: omittedFor(answers, layers),
    warnings: warningsFor(answers),
  };
}

function cloneAnswers(answers: CliAnswers): CliAnswers {
  return {
    ...answers,
    modules: [...answers.modules],
    signIn: [...answers.signIn],
    oauthProviders: answers.oauthProviders ? [...answers.oauthProviders] : undefined,
    project: {
      ...answers.project,
      extraLocales: [...(answers.project.extraLocales ?? [])],
    },
  };
}

export function applyFollowUps(answers: CliAnswers): CliAnswers {
  const next = cloneAnswers(answers);
  const inventoryOn = next.modules.includes("inventory");
  const oauthOn = next.signIn.includes("oauth-client");
  if (inventoryOn && next.costing === undefined) {
    const costing = followUps().find((item) => item.id === "costing");
    next.costing = typeof costing?.default === "string" ? costing.default : "fifo";
  }
  if (!inventoryOn) delete next.costing;
  if (oauthOn && (!next.oauthProviders || next.oauthProviders.length === 0)) {
    const oauth = followUps().find((item) => item.id === "oauthProviders");
    next.oauthProviders = asStringArray(oauth?.default);
    if (next.oauthProviders.length === 0) next.oauthProviders = ["google"];
  }
  if (!oauthOn) delete next.oauthProviders;
  return next;
}

function withChoice(
  answers: CliAnswers,
  menuId: string,
  value: string,
  multi: boolean,
): CliAnswers {
  const next = cloneAnswers(answers);
  if (menuId === "project") return next;
  if (menuId === "modules" || menuId === "signIn" || menuId === "oauthProviders") {
    const current = asStringArray(
      (next as unknown as Record<string, unknown>)[menuId],
    );
    const selected = current.includes(value)
      ? current.filter((item) => item !== value)
      : [...current, value];
    (next as unknown as Record<string, unknown>)[menuId] = selected;
    return applyFollowUps(next);
  }
  if (multi) {
    return next;
  }
  (next as unknown as Record<string, unknown>)[menuId] = value;
  if (menuId === "archetype" && (value === "document-erp" || value === "service-job")) {
    next.modules = ["documents"];
  }
  return applyFollowUps(next);
}

export function optionDisabledReason(
  answers: CliAnswers,
  menu: CliQuestion | CliFollowUp,
  option: CliOption,
): string | null {
  if (!option.offered) return cliData.notOfferedReason;
  const selected = chosenValues(answers, menu.id).includes(option.value);
  if (selected && menu.multi) return null;
  if (selected && !menu.multi) return null;
  const tentative = withChoice(answers, menu.id, option.value, menu.multi === true);
  return constraintReason(tentative);
}

export function selectOption(
  answers: CliAnswers,
  menu: CliQuestion | CliFollowUp,
  option: CliOption,
): CliAnswers {
  if (optionDisabledReason(answers, menu, option)) return answers;
  return withChoice(answers, menu.id, option.value, menu.multi === true);
}

export function answersJson(answers: CliAnswers): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    archetype: answers.archetype,
    http: answers.http,
    orm: answers.orm,
    sibling: answers.sibling,
    tenancy: answers.tenancy,
    gateway: answers.gateway,
    frontend: answers.frontend,
    buildOrder: answers.buildOrder,
    modules: [...answers.modules].sort(),
    signIn: [...answers.signIn].sort(),
    authorization: answers.authorization,
    deploy: answers.deploy,
    project: {
      name: answers.project.name.trim() || "my-erp",
      scope: answers.project.scope?.trim() ? answers.project.scope.trim() : null,
      extraLocales: [...answers.project.extraLocales],
      gitInit: answers.project.gitInit,
      install: answers.project.install,
    },
  };
  if (answers.costing) payload.costing = answers.costing;
  if (answers.oauthProviders) payload.oauthProviders = [...answers.oauthProviders].sort();
  return payload;
}

export function initCommand(answers: CliAnswers): string {
  const name = answers.project.name.trim() || "my-erp";
  return `eristack init ${name} --answers answers.json --yes`;
}

export function illustrationKey(menuId: string, value: string): string {
  return `${menuId}:${value}`;
}

export function activeFollowUps(answers: CliAnswers): CliFollowUp[] {
  return followUps().filter((followUp) => followUpActive(followUp, answers));
}
