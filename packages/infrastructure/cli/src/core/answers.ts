import { CliError } from "./errors.js";
import type {
  DecisionsDoc,
  FollowUp,
  ProjectAnswers,
  Question,
  ResolvedAnswers,
} from "./types.js";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function asString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new CliError("ANSWERS_INVALID", `${field} must be a non-empty string`);
  }
  return value;
}

function asStringArray(value: unknown, field: string): string[] {
  if (!Array.isArray(value) || value.some((item) => typeof item !== "string")) {
    throw new CliError("ANSWERS_INVALID", `${field} must be an array of strings`);
  }
  return [...value].map(String).sort();
}

function optionValues(question: Question | FollowUp): Set<string> {
  return new Set(question.options.map((option) => option.value));
}

function questionById(decisions: DecisionsDoc, id: string): Question {
  const found = decisions.questions.find((question) => question.id === id);
  if (!found) {
    throw new CliError("ANSWERS_INVALID", `Unknown question id ${id}`);
  }
  return found;
}

function followUpById(decisions: DecisionsDoc, id: string): FollowUp | undefined {
  const top = decisions.followUps.find((item) => item.id === id);
  if (top) return top;
  for (const question of decisions.questions) {
    const nested = question.followUps?.find((item) => item.id === id);
    if (nested) return nested;
  }
  return undefined;
}

function archetypeModules(archetype: string): string[] | null {
  if (archetype === "document-erp" || archetype === "service-job") {
    return ["documents"];
  }
  if (archetype === "inventory-accounting") {
    return ["accounting", "documents", "inventory"];
  }
  return null;
}

function readProject(
  raw: unknown,
  fallbackName: string | undefined,
  useDefaults: boolean,
): ProjectAnswers {
  const record = raw === undefined ? {} : raw;
  if (!isRecord(record)) {
    throw new CliError("ANSWERS_INVALID", "project must be an object");
  }
  const nameValue = record.name ?? fallbackName;
  if (typeof nameValue !== "string" || nameValue.trim() === "") {
    throw new CliError("ANSWERS_INVALID", "project.name is required");
  }
  const scope =
    record.scope === undefined
      ? null
      : record.scope === null
        ? null
        : asString(record.scope, "project.scope");
  const extraLocales =
    record.extraLocales === undefined
      ? []
      : asStringArray(record.extraLocales, "project.extraLocales");
  const gitInit =
    record.gitInit === undefined
      ? useDefaults
        ? true
        : true
      : Boolean(record.gitInit);
  const install =
    record.install === undefined
      ? useDefaults
        ? true
        : true
      : Boolean(record.install);
  if (record.gitInit !== undefined && typeof record.gitInit !== "boolean") {
    throw new CliError("ANSWERS_INVALID", "project.gitInit must be a boolean");
  }
  if (record.install !== undefined && typeof record.install !== "boolean") {
    throw new CliError("ANSWERS_INVALID", "project.install must be a boolean");
  }
  return {
    name: nameValue.trim(),
    scope,
    extraLocales,
    gitInit,
    install,
  };
}

function pickScalar(
  raw: Record<string, unknown>,
  question: Question,
  useDefaults: boolean,
): string {
  const value = raw[question.id];
  if (value === undefined) {
    if (!useDefaults) {
      throw new CliError("ANSWERS_INVALID", `Missing answer: ${question.id}`);
    }
    if (typeof question.default !== "string") {
      throw new CliError(
        "ANSWERS_INVALID",
        `Question ${question.id} has no scalar default`,
      );
    }
    return question.default;
  }
  const text = asString(value, question.id);
  if (!optionValues(question).has(text) && question.id !== "project") {
    throw new CliError(
      "ANSWERS_INVALID",
      `${question.id} value ${text} is not an option`,
    );
  }
  return text;
}

function pickMulti(
  raw: Record<string, unknown>,
  question: Question,
  useDefaults: boolean,
  preset: string[] | null,
): string[] {
  const value = raw[question.id];
  let selected: string[];
  if (value === undefined) {
    if (preset) selected = [...preset];
    else if (!useDefaults) {
      throw new CliError("ANSWERS_INVALID", `Missing answer: ${question.id}`);
    } else if (Array.isArray(question.default)) {
      selected = question.default.map(String);
    } else {
      selected = [];
    }
  } else {
    selected = asStringArray(value, question.id);
  }
  const allowed = optionValues(question);
  for (const item of selected) {
    if (!allowed.has(item)) {
      throw new CliError(
        "ANSWERS_INVALID",
        `${question.id} value ${item} is not an option`,
      );
    }
  }
  return [...new Set(selected)].sort();
}

export type NormalizeOptions = {
  useDefaults: boolean;
  fallbackName?: string;
};

export function normalizeAnswers(
  raw: unknown,
  decisions: DecisionsDoc,
  options: NormalizeOptions,
): ResolvedAnswers {
  if (!isRecord(raw)) {
    throw new CliError("ANSWERS_INVALID", "Answers must be a JSON object");
  }

  const archetype = pickScalar(
    raw,
    questionById(decisions, "archetype"),
    options.useDefaults,
  );
  const preset = raw.modules === undefined ? archetypeModules(archetype) : null;

  const modules = pickMulti(
    raw,
    questionById(decisions, "modules"),
    options.useDefaults,
    preset,
  );
  const signIn = pickMulti(
    raw,
    questionById(decisions, "signIn"),
    options.useDefaults,
    null,
  );

  const answers: ResolvedAnswers = {
    archetype,
    http: pickScalar(raw, questionById(decisions, "http"), options.useDefaults),
    orm: pickScalar(raw, questionById(decisions, "orm"), options.useDefaults),
    sibling: pickScalar(
      raw,
      questionById(decisions, "sibling"),
      options.useDefaults,
    ),
    tenancy: pickScalar(
      raw,
      questionById(decisions, "tenancy"),
      options.useDefaults,
    ),
    gateway: pickScalar(
      raw,
      questionById(decisions, "gateway"),
      options.useDefaults,
    ),
    frontend: pickScalar(
      raw,
      questionById(decisions, "frontend"),
      options.useDefaults,
    ),
    buildOrder: pickScalar(
      raw,
      questionById(decisions, "buildOrder"),
      options.useDefaults,
    ),
    modules,
    signIn,
    authorization: pickScalar(
      raw,
      questionById(decisions, "authorization"),
      options.useDefaults,
    ),
    deploy: pickScalar(
      raw,
      questionById(decisions, "deploy"),
      options.useDefaults,
    ),
    project: readProject(raw.project, options.fallbackName, options.useDefaults),
  };

  if (raw.costing !== undefined) {
    const costingFollowUp = followUpById(decisions, "costing");
    const costing = asString(raw.costing, "costing");
    if (costingFollowUp && !optionValues(costingFollowUp).has(costing)) {
      throw new CliError(
        "ANSWERS_INVALID",
        `costing value ${costing} is not an option`,
      );
    }
    answers.costing = costing;
  } else if (modules.includes("inventory") && options.useDefaults) {
    const costingFollowUp = followUpById(decisions, "costing");
    if (costingFollowUp && typeof costingFollowUp.default === "string") {
      answers.costing = costingFollowUp.default;
    }
  }

  if (raw.oauthProviders !== undefined) {
    answers.oauthProviders = asStringArray(raw.oauthProviders, "oauthProviders");
  } else if (signIn.includes("oauth-client") && options.useDefaults) {
    const oauth = followUpById(decisions, "oauthProviders");
    if (oauth && Array.isArray(oauth.default)) {
      answers.oauthProviders = oauth.default.map(String).sort();
    }
  }

  if (raw.qa !== undefined) {
    const qaFollowUp = followUpById(decisions, "qa");
    const qa = asString(raw.qa, "qa");
    if (qaFollowUp && !optionValues(qaFollowUp).has(qa)) {
      throw new CliError("ANSWERS_INVALID", `qa value ${qa} is not an option`);
    }
    answers.qa = qa;
  } else if (answers.frontend === "react" && options.useDefaults) {
    const qaFollowUp = followUpById(decisions, "qa");
    if (qaFollowUp && typeof qaFollowUp.default === "string") {
      answers.qa = qaFollowUp.default;
    }
  }

  return answers;
}

export function parseAnswersJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new CliError("ANSWERS_INVALID", "Answers file is not valid JSON");
  }
}

export function answersFromPreset(
  decisions: DecisionsDoc,
  presetId: string,
): Record<string, unknown> {
  const example = decisions.examples.find((item) => item.id === presetId);
  if (!example) {
    throw new CliError("ANSWERS_INVALID", `Unknown preset ${presetId}`);
  }
  return example.answers;
}
