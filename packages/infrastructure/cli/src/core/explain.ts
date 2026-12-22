import { CliError } from "./errors.js";
import type { DecisionsDoc, FollowUp, Question, StandardsDoc } from "./types.js";
import { LAYER_ORDER } from "./types.js";
import { CLI_ERROR_CODES } from "./errors.js";

export type ExplainKind =
  | "standard"
  | "decision"
  | "option"
  | "layer"
  | "error"
  | "ids";

export type ExplainResult = {
  id: string;
  intent: string[];
  kind: ExplainKind;
  packages: string[];
  rule: string;
  skills: string[];
  title: string;
  why: string;
};

type CatalogEntry = ExplainResult & { aliases: string[] };

const LAYER_WHY: Record<string, string> = {
  base: "Always-on ERP skeleton: monorepo shape, locales, CI, contracts, domain, and db packages.",
  "http-express": "Express presentation layer with package create*Router adapters.",
  "http-nest": "NestJS presentation layer with registerAsync modules and explicit @Inject.",
  "orm-drizzle": "Primary Drizzle persistence: openDrizzle, dialect pgsql in production, sqlite in tests.",
  "orm-prisma": "Primary Prisma persistence: openPrisma and generated fragments; one migrator.",
  "orm-drizzle-sibling": "Drizzle sibling stores when Prisma is primary; sibling does not own migrations.",
  "orm-prisma-sibling": "Prisma sibling stores when Drizzle is primary; sibling does not own migrations.",
  tenancy: "Schema-per-tenant isolation with control routes and per-tenant JWT audience.",
  "gateway-vercel": "Vercel tenant gateway in front of {tenant}.domain hosts.",
  "frontend-react": "React + Vite web app for list and document screens.",
  qa: "Playwright QA preset: defineQaConfig, loginSetup, crawl spec, and qa.yml.",
  "buildorder-backseat-first": "Horizon A Backseat mock API in the browser before the real backend.",
  "module-documents": "Documents with QUPS lines, doc-number, version, and pbac transitions.",
  "module-accounting": "Financial ledger posting for published documents.",
  "module-inventory": "Stock movement, locations, and valuations for the chosen costing method.",
  "module-payments": "Payment-manager settlement of published documents.",
  "module-messaging": "Email, SMS, and WhatsApp through the comms hub and outbox.",
  "module-files": "File manager, PDF, and spreadsheet export.",
  "oauth-client": "OAuth sign-in consumer; sessions still issue through jwt-auth.",
  "oauth-provider": "OAuth provider for partner apps after jwt-auth login.",
  "magic-link": "Magic-link email sign-in that issues a jwt-auth session on redeem.",
  "api-keys": "Partner API keys with rate-limit, api-key, then idempotency guard order.",
  abac: "Attribute policies beside RBAC; denied requests use POLICY_DENIED.",
  "deploy-vercel": "Vercel function adapter, maxDuration notes, and hosted Postgres.",
  "deploy-node": "Long-running Node host; still Postgres in production.",
};

const ERROR_WHY: Record<string, { title: string; rule: string; why: string }> = {
  ANSWERS_INVALID: {
    title: "Answers invalid",
    rule: "plan and init need a complete, well-typed answers file or preset.",
    why: "Non-interactive runs cannot guess missing keys. Pass --answers or --preset, or --yes to fill schema defaults.",
  },
  CONSTRAINT_VIOLATED: {
    title: "Constraint violated",
    rule: "Chosen answers must satisfy requires/conflicts and offered: true.",
    why: "The resolver rejects illegal combinations and options this CLI version does not ship.",
  },
  DIR_NOT_EMPTY: {
    title: "Directory not empty",
    rule: "init writes only into an empty directory.",
    why: "The generator never merges into an existing tree.",
  },
  EXPLAIN_UNKNOWN: {
    title: "Explain unknown",
    rule: "explain needs a known standard, decision, option, layer, or error code.",
    why: "Unknown ids return close matches so the caller can retry.",
  },
  ADD_NOT_ADDITIVE: {
    title: "Add not additive",
    rule: "Foundations chosen at init cannot be added later.",
    why: "HTTP framework, ORM, frontend, build order, deploy, and archetype stay as answered in eristack.json. Use add for tenancy, gateway, sign-in extras, ABAC, and offered modules.",
  },
  ADD_CONFLICT: {
    title: "Add conflict",
    rule: "add writes nothing when a file it must change was edited and a marker cannot absorb the change.",
    why: "Restore the generated file, or re-apply the edit after add. --dry-run lists the files that would change.",
  },
};

function menus(decisions: DecisionsDoc): Array<Question | FollowUp> {
  return [
    ...decisions.questions,
    ...decisions.followUps,
    ...decisions.questions.flatMap((question) => question.followUps ?? []),
  ];
}

function intentLines(skills: string[]): string[] {
  return skills.map((skill) => `pnpm exec intent load ${skill}`);
}

function catalog(
  decisions: DecisionsDoc,
  standards: StandardsDoc,
): CatalogEntry[] {
  const entries: CatalogEntry[] = [];

  entries.push({
    aliases: ["ids", "id-rule", "uuid-v7"],
    id: "ids",
    intent: intentLines(["@eristack/primitives#entity-id-core"]),
    kind: "ids",
    packages: ["@eristack/primitives/entity-id"],
    rule: standards.ids.note,
    skills: ["@eristack/primitives#entity-id-core"],
    title: "Id rule",
    why: `App-supplied ids are ${standards.ids.appSupplied}; library-generated ids are ${standards.ids.libraryGenerated}.`,
  });

  for (const standard of standards.standards) {
    entries.push({
      aliases: [standard.id, standard.title.toLowerCase().replace(/\s+/g, "-")],
      id: standard.id,
      intent: intentLines(standard.skills),
      kind: "standard",
      packages: standard.packages,
      rule: standard.rule,
      skills: standard.skills,
      title: standard.title,
      why: standard.doctorCheck,
    });
  }

  for (const menu of menus(decisions)) {
    entries.push({
      aliases: [menu.id],
      id: menu.id,
      intent: intentLines(["@eristack/cli#cli-init"]),
      kind: "decision",
      packages: [],
      rule: menu.question,
      skills: ["@eristack/cli#cli-init"],
      title: menu.question,
      why: `Default: ${JSON.stringify(menu.default)}. Only real trade-offs are questions.`,
    });
    for (const option of menu.options) {
      const optionId = `${menu.id}:${option.value}`;
      entries.push({
        aliases: [optionId, option.value, option.label.toLowerCase()],
        id: optionId,
        intent: intentLines(["@eristack/cli#cli-init"]),
        kind: "option",
        packages: [],
        rule: option.effect,
        skills: ["@eristack/cli#cli-init"],
        title: option.label,
        why: option.effect,
      });
    }
  }

  for (const layer of LAYER_ORDER) {
    if (layer === "fixture-package") continue;
    entries.push({
      aliases: [layer],
      id: layer,
      intent: intentLines(["@eristack/cli#cli-init"]),
      kind: "layer",
      packages: [],
      rule: LAYER_WHY[layer] ?? `Composer layer ${layer}.`,
      skills: ["@eristack/cli#cli-init"],
      title: layer,
      why: LAYER_WHY[layer] ?? `Composer layer ${layer}.`,
    });
  }

  for (const code of CLI_ERROR_CODES) {
    const meta = ERROR_WHY[code];
    entries.push({
      aliases: [code, code.toLowerCase()],
      id: code,
      intent: intentLines(["@eristack/cli#cli-init"]),
      kind: "error",
      packages: [],
      rule: meta?.rule ?? code,
      skills: ["@eristack/cli#cli-init"],
      title: meta?.title ?? code,
      why: meta?.why ?? code,
    });
  }

  return entries;
}

function normalizeId(id: string): string {
  return id.trim().toLowerCase();
}

function levenshtein(left: string, right: string): number {
  const rows = left.length + 1;
  const cols = right.length + 1;
  const grid: number[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => 0),
  );
  for (let i = 0; i < rows; i++) grid[i]![0] = i;
  for (let j = 0; j < cols; j++) grid[0]![j] = j;
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      const cost = left[i - 1] === right[j - 1] ? 0 : 1;
      grid[i]![j] = Math.min(
        (grid[i - 1]![j] ?? 0) + 1,
        (grid[i]![j - 1] ?? 0) + 1,
        (grid[i - 1]![j - 1] ?? 0) + cost,
      );
    }
  }
  return grid[left.length]![right.length] ?? Math.max(left.length, right.length);
}

function closeMatches(query: string, entries: CatalogEntry[]): string[] {
  const scored = entries
    .map((entry) => {
      const keys = [entry.id, ...entry.aliases].map(normalizeId);
      const best = Math.min(
        ...keys.map((key) => {
          if (key.startsWith(query) || query.startsWith(key) || key.includes(query)) {
            return 0;
          }
          const prefix = key.slice(0, Math.max(query.length, 1));
          return Math.min(levenshtein(query, key), levenshtein(query, prefix));
        }),
      );
      return { id: entry.id, score: best };
    })
    .filter((item) => item.score <= 4)
    .sort((a, b) => a.score - b.score || a.id.localeCompare(b.id));
  const unique: string[] = [];
  for (const item of scored) {
    if (!unique.includes(item.id)) unique.push(item.id);
    if (unique.length >= 8) break;
  }
  return unique;
}

function matchesQuery(entry: CatalogEntry, query: string): boolean {
  const keys = [entry.id, ...entry.aliases].map(normalizeId);
  if (keys.includes(query)) return true;
  return keys.some((key) => key.startsWith(query) && query.length >= 4);
}

export function explainId(
  rawId: string,
  decisions: DecisionsDoc,
  standards: StandardsDoc,
): ExplainResult {
  const query = normalizeId(rawId);
  if (!query) {
    throw new CliError("EXPLAIN_UNKNOWN", "explain needs an id");
  }
  const entries = catalog(decisions, standards);
  const exact = entries.filter((entry) =>
    [entry.id, ...entry.aliases].map(normalizeId).includes(query),
  );
  const prefixed =
    exact.length > 0
      ? exact
      : entries.filter((entry) => matchesQuery(entry, query));
  const uniqueIds = [...new Set(prefixed.map((entry) => entry.id))];
  if (uniqueIds.length === 1) {
    const found = prefixed.find((entry) => entry.id === uniqueIds[0]);
    if (!found) {
      throw new CliError("EXPLAIN_UNKNOWN", `Unknown id ${rawId}`);
    }
    return {
      id: found.id,
      intent: found.intent,
      kind: found.kind,
      packages: found.packages,
      rule: found.rule,
      skills: found.skills,
      title: found.title,
      why: found.why,
    };
  }
  const matches = uniqueIds.length > 1 ? uniqueIds : closeMatches(query, entries);
  const suffix =
    matches.length > 0 ? ` Close matches: ${matches.join(", ")}` : "";
  throw new CliError("EXPLAIN_UNKNOWN", `Unknown id ${rawId}.${suffix}`);
}

export function renderExplainText(result: ExplainResult): string {
  const lines = [
    `${result.kind} ${result.id}`,
    result.title,
    `rule: ${result.rule}`,
    `why: ${result.why}`,
  ];
  if (result.packages.length > 0) {
    lines.push(`packages: ${result.packages.join(", ")}`);
  }
  if (result.skills.length > 0) {
    lines.push(`skills: ${result.skills.join(", ")}`);
    lines.push(...result.intent);
  }
  return `${lines.join("\n")}\n`;
}
