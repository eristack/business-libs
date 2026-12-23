import { normalizeAnswers } from "../../src/core/answers.js";
import { resolveAnswers } from "../../src/core/resolve.js";
import type { DecisionsDoc, ResolvedAnswers, StandardsDoc } from "../../src/core/types.js";

type RawAnswers = Record<string, unknown> & { modules: string[]; signIn: string[] };

/** One offered value of one question, written `question=value`. */
export type Choice = { id: string; question: string; value: string; multi: boolean };

const BASE: RawAnswers = {
  archetype: "custom",
  authorization: "rbac",
  buildOrder: "backend-first",
  deploy: "node",
  frontend: "api-only",
  gateway: "none",
  http: "express",
  modules: ["documents"],
  orm: "drizzle",
  project: { extraLocales: [], gitInit: false, install: false, name: "pair", scope: null },
  sibling: "none",
  signIn: [],
  tenancy: "single",
};

/** Some choices need another one first (the gateway needs tenancy, QA needs React). */
const CONTEXTS: Array<Record<string, string>> = [
  {},
  { frontend: "react" },
  { deploy: "vercel", tenancy: "schema-per-tenant" },
  { deploy: "vercel", frontend: "react", tenancy: "schema-per-tenant" },
];

export function offeredChoices(decisions: DecisionsDoc): Choice[] {
  const menus = [
    ...decisions.questions,
    ...decisions.followUps,
    ...decisions.questions.flatMap((question) => question.followUps ?? []),
  ];
  return menus
    .filter((menu) => menu.id !== "archetype" && menu.id !== "project")
    .flatMap((menu) =>
      menu.options
        .filter((option) => option.offered)
        .map((option) => ({
          id: `${menu.id}=${option.value}`,
          multi: menu.multi === true,
          question: menu.id,
          value: option.value,
        })),
    );
}

function applyChoice(answers: RawAnswers, choice: Choice): void {
  if (choice.question === "modules") {
    answers.modules = [...new Set([...answers.modules, choice.value])];
  } else if (choice.question === "signIn") {
    answers.signIn = [...new Set([...answers.signIn, choice.value])];
  } else if (choice.question === "oauthProviders") {
    answers.signIn = [...new Set([...answers.signIn, "oauth-client"])];
    answers.oauthProviders = [choice.value];
  } else {
    if (choice.question === "costing") {
      answers.modules = [...new Set([...answers.modules, "inventory"])];
    }
    answers[choice.question] = choice.value;
  }
}

/** Every pair of offered choices the resolver accepts, with answers that contain both. */
export function acceptedPairs(
  decisions: DecisionsDoc,
  standards: StandardsDoc,
): Array<{ id: string; answers: ResolvedAnswers }> {
  const choices = offeredChoices(decisions);
  const pairs: Array<{ id: string; answers: ResolvedAnswers }> = [];
  choices.forEach((left, index) => {
    for (const right of choices.slice(index + 1)) {
      if (left.question === right.question && !left.multi) continue;
      for (const context of CONTEXTS) {
        const raw = structuredClone({ ...BASE, ...context });
        applyChoice(raw, left);
        applyChoice(raw, right);
        // A later choice may not undo an earlier one.
        if (!choiceIds(raw).has(left.id) || !choiceIds(raw).has(right.id)) continue;
        const answers = normalizeAnswers(raw, decisions, { useDefaults: true });
        if (!resolveAnswers(answers, decisions, standards).ok) continue;
        pairs.push({ answers, id: `${left.id} + ${right.id}` });
        break;
      }
    }
  });
  return pairs;
}

function offeredValues(decisions: DecisionsDoc, question: string): string[] {
  return offeredChoices(decisions)
    .filter((choice) => choice.question === question)
    .map((choice) => choice.value);
}

/** Every accepted mix of the single-choice options, with every module and extra that mix allows. */
export function fullestApps(
  decisions: DecisionsDoc,
  standards: StandardsDoc,
): Array<{ id: string; answers: ResolvedAnswers }> {
  let bases: Array<Record<string, string>> = [{}];
  for (const question of ["http", "orm", "sibling", "tenancy", "gateway", "frontend", "buildOrder", "deploy"]) {
    bases = bases.flatMap((base) =>
      offeredValues(decisions, question).map((value) => ({ ...base, [question]: value })),
    );
  }
  const apps: Array<{ id: string; answers: ResolvedAnswers }> = [];
  for (const base of bases) {
    for (const modules of [offeredValues(decisions, "modules"), ["documents"]]) {
      const raw = {
        ...structuredClone(BASE),
        ...base,
        authorization: "rbac-abac",
        modules,
        signIn: offeredValues(decisions, "signIn"),
        ...(base.frontend === "react" ? { qa: "playwright" } : {}),
      };
      const answers = normalizeAnswers(raw, decisions, { useDefaults: true });
      if (!resolveAnswers(answers, decisions, standards).ok) continue;
      apps.push({ answers, id: `everything on: ${Object.values(base).join(" ")}` });
      break;
    }
  }
  return apps;
}

export function choiceIds(answers: Record<string, unknown>): Set<string> {
  const ids = new Set<string>();
  for (const [question, value] of Object.entries(answers)) {
    if (question === "archetype" || question === "project") continue;
    for (const item of Array.isArray(value) ? value : [value]) {
      if (typeof item === "string") ids.add(`${question}=${item}`);
    }
  }
  return ids;
}
