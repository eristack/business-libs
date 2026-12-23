import { normalizeAnswers } from "./answers.js";
import { CliError } from "./errors.js";
import { buildQuestions } from "./questions.js";
import { resolveAnswers } from "./resolve.js";
import type {
  ConstraintWhen,
  DecisionOption,
  DecisionsDoc,
  FollowUp,
  ProjectField,
  StandardsDoc,
} from "./types.js";
import { NOT_OFFERED } from "./types.js";

/** The part of a Node `Readable` the prompt uses, so the same prompt also runs in a browser. */
export type PromptInput = {
  on(event: string, listener: (chunk: string | Uint8Array) => void): unknown;
  resume(): unknown;
  readableEnded?: boolean;
};

export type PromptStreams = {
  stdin: PromptInput;
  stderr: (text: string) => void;
};

type PromptQuestion = {
  id: string;
  question: string;
  multi: boolean;
  options: DecisionOption[];
  default: unknown;
  followUps?: FollowUp[];
  fields?: ProjectField[];
};

function offeredOptions(options: DecisionOption[]): DecisionOption[] {
  return options.filter((option) => option.offered);
}

function listIncludes(value: unknown, item: string): boolean {
  return Array.isArray(value) && value.includes(item);
}

function matchWhen(raw: Record<string, unknown>, when: ConstraintWhen): boolean {
  for (const [key, expected] of Object.entries(when)) {
    if (key === "modulesIncludes") {
      if (typeof expected !== "string" || !listIncludes(raw.modules, expected)) {
        return false;
      }
      continue;
    }
    if (key === "modulesExcludes") {
      if (typeof expected !== "string" || listIncludes(raw.modules, expected)) {
        return false;
      }
      continue;
    }
    if (key === "signInIncludes") {
      if (typeof expected !== "string" || !listIncludes(raw.signIn, expected)) {
        return false;
      }
      continue;
    }
    if (key === "costingPresent") {
      if (Boolean(expected) !== (raw.costing !== undefined)) return false;
      continue;
    }
    const actual = raw[key];
    if (actual !== expected) return false;
  }
  return true;
}

function followUpActive(followUp: FollowUp, raw: Record<string, unknown>): boolean {
  if (!followUp.when) return true;
  return matchWhen(raw, followUp.when);
}

function formatDefault(value: unknown): string {
  if (Array.isArray(value)) return value.length === 0 ? "(none)" : value.join(", ");
  if (value === null || value === undefined) return "(none)";
  if (typeof value === "boolean") return value ? "yes" : "no";
  return String(value);
}

function parseChoice(
  line: string,
  options: DecisionOption[],
  fallback: unknown,
): string | undefined {
  const trimmed = line.trim();
  if (trimmed === "") {
    return typeof fallback === "string" ? fallback : undefined;
  }
  const index = Number(trimmed);
  if (Number.isInteger(index) && index >= 1 && index <= options.length) {
    return options[index - 1]?.value;
  }
  const byValue = options.find((option) => option.value === trimmed);
  if (byValue) return byValue.value;
  const byLabel = options.find(
    (option) => option.label.toLowerCase() === trimmed.toLowerCase(),
  );
  return byLabel?.value;
}

function parseMulti(
  line: string,
  options: DecisionOption[],
  fallback: unknown,
): string[] | undefined {
  const trimmed = line.trim();
  if (trimmed === "") {
    if (Array.isArray(fallback)) return fallback.map(String);
    return [];
  }
  if (trimmed === "-" || trimmed.toLowerCase() === "none") return [];
  const tokens = trimmed.split(/[,\s]+/).filter(Boolean);
  const selected: string[] = [];
  for (const token of tokens) {
    const value = parseChoice(token, options, undefined);
    if (!value) return undefined;
    selected.push(value);
  }
  return [...new Set(selected)].sort();
}

function knownOption(
  menus: Array<{ options: DecisionOption[] }>,
  typed: string,
): DecisionOption | undefined {
  for (const menu of menus) {
    const found = menu.options.find(
      (option) =>
        option.value === typed || option.label.toLowerCase() === typed.toLowerCase(),
    );
    if (found) return found;
  }
  return undefined;
}

function followUpDefault(
  decisions: DecisionsDoc,
  id: string,
): unknown {
  const top = decisions.followUps.find((item) => item.id === id);
  if (top) return top.default;
  for (const question of decisions.questions) {
    const nested = question.followUps?.find((item) => item.id === id);
    if (nested) return nested.default;
  }
  return undefined;
}

function withPendingFollowUpDefaults(
  raw: Record<string, unknown>,
  decisions: DecisionsDoc,
): Record<string, unknown> {
  const next = { ...raw };
  if (listIncludes(next.modules, "inventory") && next.costing === undefined) {
    const fallback = followUpDefault(decisions, "costing");
    if (typeof fallback === "string") next.costing = fallback;
  }
  if (
    listIncludes(next.signIn, "oauth-client") &&
    next.oauthProviders === undefined
  ) {
    const fallback = followUpDefault(decisions, "oauthProviders");
    if (Array.isArray(fallback)) next.oauthProviders = fallback.map(String);
  }
  return next;
}

function trialResolve(
  raw: Record<string, unknown>,
  decisions: DecisionsDoc,
  standards: StandardsDoc,
  fallbackName: string | undefined,
): string | null {
  try {
    const answers = normalizeAnswers(withPendingFollowUpDefaults(raw, decisions), decisions, {
      fallbackName: fallbackName ?? "prompt-app",
      useDefaults: true,
    });
    const resolved = resolveAnswers(answers, decisions, standards);
    if (!resolved.ok) return resolved.reason;
    return null;
  } catch (error) {
    if (error instanceof CliError) return error.reason;
    return error instanceof Error ? error.message : String(error);
  }
}

function printMenu(
  stderr: (text: string) => void,
  question: string,
  options: DecisionOption[],
  fallback: unknown,
  multi: boolean,
): void {
  stderr(`${question}\n`);
  options.forEach((option, index) => {
    stderr(`  ${index + 1}) ${option.value} — ${option.label}\n`);
  });
  const hint = multi
    ? `comma-separated values or numbers; empty keeps ${formatDefault(fallback)}`
    : `number or value; empty keeps ${formatDefault(fallback)}`;
  stderr(`  [${hint}]\n`);
}

class LineReader {
  private buffer = "";
  private ended = false;
  private readonly pending: Array<(line: string | null) => void> = [];

  constructor(stdin: PromptInput) {
    stdin.on("data", (chunk) => {
      this.buffer += String(chunk);
      this.flush();
    });
    stdin.on("end", () => {
      this.ended = true;
      this.flush();
    });
    stdin.on("error", () => {
      this.ended = true;
      this.flush();
    });
    if (stdin.readableEnded) {
      this.ended = true;
    }
    stdin.resume();
  }

  private flush(): void {
    while (this.pending.length > 0) {
      const newline = this.buffer.indexOf("\n");
      if (newline >= 0) {
        const line = this.buffer.slice(0, newline).replace(/\r$/, "");
        this.buffer = this.buffer.slice(newline + 1);
        this.pending.shift()?.(line);
        continue;
      }
      if (this.ended) {
        const rest = this.buffer;
        this.buffer = "";
        this.pending.shift()?.(rest === "" ? null : rest);
        continue;
      }
      break;
    }
  }

  readLine(): Promise<string | null> {
    return new Promise((resolve) => {
      this.pending.push(resolve);
      this.flush();
    });
  }
}

async function askLine(
  lines: LineReader,
  stderr: (text: string) => void,
  prompt: string,
): Promise<string> {
  stderr(prompt);
  const line = await lines.readLine();
  if (line === null) {
    stderr("ANSWERS_INVALID: prompt input ended before all questions were answered\n");
    throw new CliError(
      "ANSWERS_INVALID",
      "prompt input ended before all questions were answered",
    );
  }
  return line;
}

async function askScalar(
  lines: LineReader,
  io: PromptStreams,
  question: PromptQuestion,
  raw: Record<string, unknown>,
  decisions: DecisionsDoc,
  standards: StandardsDoc,
  fallbackName: string | undefined,
  allMenus: Array<{ options: DecisionOption[] }>,
): Promise<string> {
  const options = offeredOptions(question.options);
  if (options.length === 0) {
    throw new CliError(
      "CONSTRAINT_VIOLATED",
      `${question.id} has no offered options in this CLI version`,
    );
  }
  const fallback =
    typeof question.default === "string" &&
    options.some((option) => option.value === question.default)
      ? question.default
      : options[0]?.value;
  for (;;) {
    printMenu(io.stderr, question.question, options, fallback, false);
    const line = await askLine(lines, io.stderr, "> ");
    const typed = line.trim();
    const chosen = parseChoice(line, options, fallback);
    if (!chosen) {
      const known = typed === "" ? undefined : knownOption(allMenus, typed);
      io.stderr(
        `${known && !known.offered ? "CONSTRAINT_VIOLATED" : "ANSWERS_INVALID"}: ${
          known && !known.offered ? NOT_OFFERED : `${question.id} value is not an offered option`
        }\n`,
      );
      continue;
    }
    const previous = raw[question.id];
    raw[question.id] = chosen;
    const reason = trialResolve(raw, decisions, standards, fallbackName);
    if (reason) {
      io.stderr(`CONSTRAINT_VIOLATED: ${reason}\n`);
      if (previous === undefined) delete raw[question.id];
      else raw[question.id] = previous;
      continue;
    }
    return chosen;
  }
}

async function askMulti(
  lines: LineReader,
  io: PromptStreams,
  question: PromptQuestion,
  raw: Record<string, unknown>,
  decisions: DecisionsDoc,
  standards: StandardsDoc,
  fallbackName: string | undefined,
  allMenus: Array<{ options: DecisionOption[] }>,
): Promise<string[]> {
  const options = offeredOptions(question.options);
  const fallback = Array.isArray(question.default)
    ? question.default.filter((value) =>
        options.some((option) => option.value === String(value)),
      )
    : [];
  for (;;) {
    printMenu(io.stderr, question.question, options, fallback, true);
    const line = await askLine(lines, io.stderr, "> ");
    const typed = line.trim();
    const chosen = parseMulti(line, options, fallback);
    if (!chosen) {
      const tokens = typed.split(/[,\s]+/).filter(Boolean);
      const blocked = tokens
        .map((token) => knownOption(allMenus, token))
        .find((option) => option && !option.offered);
      io.stderr(
        `${blocked ? "CONSTRAINT_VIOLATED" : "ANSWERS_INVALID"}: ${
          blocked ? NOT_OFFERED : `${question.id} value is not an offered option`
        }\n`,
      );
      continue;
    }
    const previous = raw[question.id];
    raw[question.id] = chosen;
    const reason = trialResolve(raw, decisions, standards, fallbackName);
    if (reason) {
      io.stderr(`CONSTRAINT_VIOLATED: ${reason}\n`);
      if (previous === undefined) delete raw[question.id];
      else raw[question.id] = previous;
      continue;
    }
    return chosen;
  }
}

function parseBoolean(line: string, fallback: boolean): boolean | undefined {
  const trimmed = line.trim().toLowerCase();
  if (trimmed === "") return fallback;
  if (trimmed === "y" || trimmed === "yes" || trimmed === "true") return true;
  if (trimmed === "n" || trimmed === "no" || trimmed === "false") return false;
  return undefined;
}

async function askProject(
  lines: LineReader,
  io: PromptStreams,
  fields: ProjectField[],
  fallbackName: string | undefined,
): Promise<Record<string, unknown>> {
  const project: Record<string, unknown> = {};
  for (const field of fields) {
    for (;;) {
      const fallback =
        field.id === "name" && fallbackName
          ? fallbackName
          : field.default !== undefined
            ? field.default
            : field.id === "name"
              ? undefined
              : field.kind === "boolean"
                ? true
                : field.kind === "string[]"
                  ? []
                  : null;
      io.stderr(
        `Project ${field.id}${field.required ? " (required)" : ""} [${formatDefault(fallback)}]\n`,
      );
      const line = await askLine(lines, io.stderr, "> ");
      const trimmed = line.trim();
      if (field.kind === "boolean") {
        const value = parseBoolean(line, Boolean(fallback));
        if (value === undefined) {
          io.stderr(`ANSWERS_INVALID: project.${field.id} must be yes or no\n`);
          continue;
        }
        project[field.id] = value;
        break;
      }
      if (field.kind === "string[]") {
        project[field.id] =
          trimmed === ""
            ? Array.isArray(fallback)
              ? fallback.map(String)
              : []
            : trimmed.split(/[,\s]+/).filter(Boolean);
        break;
      }
      if (trimmed === "") {
        if (field.id === "name") {
          if (typeof fallback === "string" && fallback.trim() !== "") {
            project.name = fallback.trim();
            break;
          }
          io.stderr("ANSWERS_INVALID: project.name is required\n");
          continue;
        }
        project[field.id] = fallback ?? null;
        break;
      }
      project[field.id] = trimmed;
      break;
    }
  }
  return project;
}

export async function promptAnswers(options: {
  decisions: DecisionsDoc;
  standards: StandardsDoc;
  fallbackName?: string;
  streams: PromptStreams;
}): Promise<Record<string, unknown>> {
  const payload = buildQuestions(options.decisions, options.standards);
  const lines = new LineReader(options.streams.stdin);
  const raw: Record<string, unknown> = {};
  const allMenus = [
    ...payload.questions,
    ...payload.followUps,
    ...payload.questions.flatMap((question) => question.followUps ?? []),
  ];

  try {
    options.streams.stderr(
      "Interactive init. Only offered options are listed. Empty input keeps the default.\n",
    );
    for (const question of payload.questions as PromptQuestion[]) {
      if (question.id === "gateway" && raw.tenancy !== "schema-per-tenant") {
        raw.gateway = "none";
        continue;
      }
      if (question.id === "project") {
        raw.project = await askProject(
          lines,
          options.streams,
          question.fields ?? [],
          options.fallbackName,
        );
        continue;
      }
      if (question.multi) {
        await askMulti(
          lines,
          options.streams,
          question,
          raw,
          options.decisions,
          options.standards,
          options.fallbackName,
          allMenus,
        );
      } else {
        await askScalar(
          lines,
          options.streams,
          question,
          raw,
          options.decisions,
          options.standards,
          options.fallbackName,
          allMenus,
        );
      }
      const nested = [
        ...(question.followUps ?? []),
        ...payload.followUps.filter((followUp) => followUp.parent === question.id),
      ];
      for (const followUp of nested) {
        if (!followUpActive(followUp, raw)) {
          if (followUp.id === "costing") delete raw.costing;
          if (followUp.id === "oauthProviders") delete raw.oauthProviders;
          continue;
        }
        const asQuestion: PromptQuestion = {
          default: followUp.default,
          id: followUp.id,
          multi: Boolean(followUp.multi),
          options: followUp.options,
          question: followUp.question,
        };
        if (asQuestion.multi) {
          await askMulti(
            lines,
            options.streams,
            asQuestion,
            raw,
            options.decisions,
            options.standards,
            options.fallbackName,
            allMenus,
          );
        } else {
          await askScalar(
            lines,
            options.streams,
            asQuestion,
            raw,
            options.decisions,
            options.standards,
            options.fallbackName,
            allMenus,
          );
        }
      }
    }
    return raw;
  } finally {
    options.streams.stdin.resume();
  }
}
