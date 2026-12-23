// What a visitor chose, and the CLI's own rules about it. No copy of those rules lives here.
import {
  normalizeAnswers,
  resolveAnswers,
  type DecisionsDoc,
  type ResolvedAnswers,
  type StandardsDoc,
} from "@eristack/cli";

/** What the CLI makes of accepted answers: layers, packages, standards and the blueprint. */
export type ResolveOk = Extract<ReturnType<typeof resolveAnswers>, { ok: true }>;

export type CliRules = { decisions: DecisionsDoc; standards: StandardsDoc };

export const MODULES = ["accounting", "inventory", "payments", "messaging", "files"] as const;
export const SIGN_INS = ["oauth-client", "magic-link", "api-keys"] as const;

export type ModuleId = (typeof MODULES)[number];
export type SignInId = (typeof SIGN_INS)[number];

export type Picks = {
  frontend: string;
  buildOrder: string;
  qa: string;
  http: string;
  orm: string;
  sibling: string;
  tenancy: string;
  gateway: string;
  /** Extra modules. Documents is always there. */
  modules: string[];
  costing: string;
  /** Extra ways to sign in. Username and password is always there. */
  signIn: string[];
  authorization: string;
  deploy: string;
  name: string;
};

type SingleQuestion = Exclude<keyof Picks, "modules" | "signIn" | "name">;
type MultiQuestion = "modules" | "signIn";

/** One option of one question, written `question=value`. */
export type OptionId = `${SingleQuestion | MultiQuestion}=${string}`;

export const DEFAULT_PICKS: Picks = {
  authorization: "rbac",
  buildOrder: "backend-first",
  costing: "fifo",
  deploy: "vercel",
  frontend: "react",
  gateway: "none",
  http: "express",
  modules: [],
  name: "acme-erp",
  orm: "drizzle",
  qa: "none",
  sibling: "none",
  signIn: [],
  tenancy: "single",
};

export const PRESETS = {
  invoicing: { modules: ["accounting", "payments"] },
  trading: { modules: ["accounting", "inventory", "files"], signIn: ["oauth-client"] },
  saas: {
    gateway: "vercel",
    signIn: ["oauth-client", "magic-link"],
    tenancy: "schema-per-tenant",
  },
  prototype: { buildOrder: "backseat-first", qa: "playwright" },
  partnerApi: { deploy: "node", frontend: "api-only", http: "nest", signIn: ["api-keys"] },
} satisfies Record<string, Partial<Picks>>;

export type PresetId = keyof typeof PRESETS;

export function presetPicks(id: PresetId, name = DEFAULT_PICKS.name): Picks {
  return { ...DEFAULT_PICKS, ...PRESETS[id], name };
}

/** What goes into answers.json. */
export function answersOf(picks: Picks): Record<string, unknown> {
  const react = picks.frontend === "react";
  return {
    archetype: "custom",
    http: picks.http,
    orm: picks.orm,
    sibling: picks.sibling,
    tenancy: picks.tenancy,
    gateway: picks.gateway,
    frontend: picks.frontend,
    ...(react && picks.qa !== "none" ? { qa: picks.qa } : {}),
    buildOrder: picks.buildOrder,
    modules: ["documents", ...MODULES.filter((id) => picks.modules.includes(id))],
    ...(picks.modules.includes("inventory") ? { costing: picks.costing } : {}),
    signIn: SIGN_INS.filter((id) => picks.signIn.includes(id)),
    authorization: picks.authorization,
    deploy: picks.deploy,
    project: { name: picks.name || DEFAULT_PICKS.name, scope: null, extraLocales: [] },
  };
}

export type Resolved =
  | { ok: true; answers: ResolvedAnswers; result: ResolveOk }
  | { ok: false; reason: string };

export function resolvePicks(rules: CliRules, picks: Picks): Resolved {
  try {
    const answers = normalizeAnswers(answersOf(picks), rules.decisions, { useDefaults: true });
    const result = resolveAnswers(answers, rules.decisions, rules.standards);
    if (!result.ok) return { ok: false, reason: result.reason };
    return { answers, ok: true, result };
  } catch (error) {
    return { ok: false, reason: error instanceof Error ? error.message : String(error) };
  }
}

function split(option: OptionId): { question: keyof Picks; value: string } {
  const at = option.indexOf("=");
  return { question: option.slice(0, at) as keyof Picks, value: option.slice(at + 1) };
}

export function isPicked(picks: Picks, option: OptionId): boolean {
  const { question, value } = split(option);
  const current = picks[question];
  return Array.isArray(current) ? current.includes(value) : current === value;
}

/** Choose an option, or switch a module or sign-in extra on and off. */
export function toggle(picks: Picks, option: OptionId): Picks {
  const { question, value } = split(option);
  const current = picks[question];
  if (!Array.isArray(current)) return { ...picks, [question]: value };
  const next = current.includes(value)
    ? current.filter((item) => item !== value)
    : [...current, value];
  return { ...picks, [question]: next };
}

/** The switches that can free a blocked choice, in the order we prefer them. */
const REPAIRS: ReadonlyArray<[keyof Picks, string | string[]]> = [
  ["qa", "none"],
  ["buildOrder", "backend-first"],
  ["gateway", "none"],
  ["sibling", "none"],
  ["tenancy", "single"],
  ["tenancy", "schema-per-tenant"],
  ["deploy", "vercel"],
  ["frontend", "react"],
  ["orm", "drizzle"],
  ["http", "express"],
  ["modules", []],
];

export type Choice = {
  picks: Picks;
  /** Other questions the CLI's rules make us change too. */
  alsoChanged: Array<keyof Picks>;
  /** Why, in the CLI's words. */
  reason: string | null;
};

/**
 * Apply an option. If the CLI refuses the result, change as few other answers as possible
 * until it accepts. No option is a dead end.
 */
export function choose(rules: CliRules, picks: Picks, option: OptionId): Choice {
  const wanted = toggle(picks, option);
  const first = resolvePicks(rules, wanted);
  if (first.ok) return { alsoChanged: [], picks: wanted, reason: null };

  const { question } = split(option);
  const repairs = REPAIRS.filter(
    ([key, value]) => key !== question && JSON.stringify(wanted[key]) !== JSON.stringify(value),
  );
  let level: Array<{ picks: Picks; from: number; changed: Array<keyof Picks> }> = [
    { changed: [], from: 0, picks: wanted },
  ];
  while (level.length > 0) {
    const next: typeof level = [];
    for (const item of level) {
      for (let index = item.from; index < repairs.length; index += 1) {
        const [key, value] = repairs[index]!;
        if (item.changed.includes(key)) continue;
        const candidate = { ...item.picks, [key]: value } as Picks;
        const changed = [...item.changed, key];
        if (resolvePicks(rules, candidate).ok) {
          return { alsoChanged: changed, picks: candidate, reason: first.reason };
        }
        next.push({ changed, from: index + 1, picks: candidate });
      }
    }
    level = next;
  }
  return { alsoChanged: [], picks, reason: first.reason };
}

const QUERY_KEYS = [
  "frontend",
  "buildOrder",
  "qa",
  "http",
  "orm",
  "sibling",
  "tenancy",
  "gateway",
  "costing",
  "authorization",
  "deploy",
  "name",
] as const;

/** Only what differs from the default, so a shared link stays short. */
export function toQuery(picks: Picks): string {
  const params = new URLSearchParams();
  for (const key of QUERY_KEYS) {
    if (key === "costing" && !picks.modules.includes("inventory")) continue;
    if (picks[key] !== DEFAULT_PICKS[key]) params.set(key, picks[key]);
  }
  if (picks.modules.length > 0) params.set("modules", picks.modules.join(","));
  if (picks.signIn.length > 0) params.set("signIn", picks.signIn.join(","));
  return params.toString().replaceAll("%2C", ",");
}

export function fromQuery(rules: CliRules, query: string): Picks | null {
  const params = new URLSearchParams(query);
  if ([...params.keys()].length === 0) return null;
  const picks: Picks = { ...DEFAULT_PICKS };
  for (const key of QUERY_KEYS) {
    const value = params.get(key);
    if (value) picks[key] = value;
  }
  const list = (key: string, known: readonly string[]) =>
    (params.get(key) ?? "").split(",").filter((item) => known.includes(item));
  picks.modules = list("modules", MODULES);
  picks.signIn = list("signIn", SIGN_INS);
  if (!isProjectName(picks.name)) picks.name = DEFAULT_PICKS.name;
  return resolvePicks(rules, picks).ok ? picks : null;
}

/** npm-safe folder and package name. */
export function isProjectName(name: string): boolean {
  return /^[a-z][a-z0-9-]{0,38}[a-z0-9]$/.test(name);
}

export function initCommand(picks: Picks): string {
  return `pnpm dlx @eristack/cli init ${picks.name} --answers answers.json`;
}
