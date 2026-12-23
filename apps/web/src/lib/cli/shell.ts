// Run one CLI or shell command against a small virtual disk. Output matches the real CLI.
import {
  answersFromPreset,
  buildLayer,
  buildQuestions,
  CLI_ERROR_CODES,
  CliError,
  compose,
  doctorExitCode,
  errorEnvelope,
  explainId,
  fileList,
  isCliError,
  LAYER_ORDER,
  mergeCapability,
  normalizeAnswers,
  parseAnswersJson,
  planAddOverlay,
  promptAnswers,
  readBlueprintAnswers,
  renderDoctorText,
  renderExplainText,
  renderQuestionsJson,
  resolveAnswers,
  resolveOrThrow,
  runDoctor,
  stableStringify,
  type DecisionsDoc,
  type FileTree,
  type Layer,
  type LayerSource,
  type PromptInput,
  type ResolvedAnswers,
  type StandardsDoc,
  type VersionCatalog,
} from "@eristack/cli";
import {
  DEFAULT_PICKS,
  isProjectName,
  MODULES,
  SIGN_INS,
  type Picks,
} from "./picks.ts";

export type ShellRules = { decisions: DecisionsDoc; standards: StandardsDoc };

export type ShellSource = {
  catalog: VersionCatalog;
  layers: Record<string, LayerSource>;
};

export type ShellFs = {
  /** Shown as `~`. The check script sets this to the temporary folder. */
  home: string;
  /** Path relative to home. Empty is home. */
  cwd: string;
  files: FileTree;
};

export type ShellWorld = {
  rules: ShellRules;
  source: ShellSource;
  /** Always the menu's current answers.json. */
  answers: string;
};

export type ShellIo = {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
};

export type ShellAsk = {
  interactive: boolean;
  readLine: () => Promise<string | null>;
  stdin: PromptInput;
};

export type ShellCopy = {
  helpShell: string;
  missingCat: string;
  missingFile: (command: string, file: string) => string;
  notFound: (command: string) => string;
};

const DEFAULT_COPY: ShellCopy = {
  helpShell: "ls\ncat <file>\npwd\nclear\nhelp\n",
  missingCat: "cat: missing file\n",
  missingFile: (command, file) => `${command}: ${file}: No such file or directory\n`,
  notFound: (command) => `${command}: command not found\n`,
};

export type ShellOk = {
  fs: ShellFs;
  code: number;
  clear: boolean;
  /** Set after a successful interactive or answered init, for the menu button. */
  initAnswers: Record<string, unknown> | null;
  /** True when init wrote files and skipped install and git. */
  skippedHost: boolean;
};

const BOOL_FLAGS = new Set([
  "dry-run",
  "fix-hints",
  "help",
  "json",
  "no-git",
  "no-install",
  "yes",
]);
const STRING_FLAGS = new Set(["answers", "cwd", "kind", "link-workspace", "preset"]);

const SHELL_COMMANDS = ["cat", "clear", "eristack", "help", "ls", "npx", "pnpm", "pwd"] as const;
const CLI_COMMANDS = ["add", "doctor", "explain", "init", "plan", "questions"] as const;
const ADD_CAPABILITIES = [
  "abac",
  "accounting",
  "api-keys",
  "documents",
  "files",
  "gateway",
  "inventory",
  "magic-link",
  "messaging",
  "oauth-client",
  "payments",
  "qa",
  "tenancy",
] as const;

export function emptyFs(home = "~"): ShellFs {
  return { cwd: "", files: {}, home };
}

export function promptOf(fs: ShellFs): string {
  return fs.cwd ? `~/${fs.cwd} $ ` : "~ $ ";
}

function usage(): string {
  return `Usage:
  eristack questions --kind erp [--json]
  eristack plan --answers <file> [--preset <id>] [--yes] [--json]
  eristack init [dir] [--answers <file>] [--preset <id>] [--yes] [--json] [--dry-run] [--no-install] [--no-git] [--link-workspace <repoRoot>]
  eristack add <capability> [--cwd dir] [--answers file] [--dry-run] [--json] [--no-install] [--link-workspace <repoRoot>]
  eristack explain <id> [--json]
  eristack doctor [--cwd dir] [--json] [--fix-hints]
`;
}

function printJson(io: ShellIo, value: unknown): void {
  io.stdout(stableStringify(value));
}

function fail(io: ShellIo, json: boolean, error: CliError): number {
  if (json) printJson(io, errorEnvelope(error));
  else io.stderr(`${error.code}: ${error.reason}\n`);
  return 1;
}

function posixJoin(...parts: string[]): string {
  const raw = parts.filter((part) => part !== "").join("/");
  const abs = raw.startsWith("/");
  const out: string[] = [];
  for (const part of raw.split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") {
      out.pop();
      continue;
    }
    out.push(part);
  }
  return `${abs ? "/" : ""}${out.join("/")}` || (abs ? "/" : "");
}

function displayPath(fs: ShellFs, rel: string): string {
  if (fs.home === "~") return rel ? `~/${rel}` : "~";
  return rel ? posixJoin(fs.home, rel) : fs.home;
}

function relFromHome(fs: ShellFs, absolute: string): string {
  if (absolute === fs.home || absolute === "~") return "";
  const prefix = fs.home === "~" ? "~/" : `${fs.home.replace(/\/$/, "")}/`;
  if (absolute.startsWith(prefix)) return absolute.slice(prefix.length);
  if (!absolute.startsWith("/") && fs.home === "~") return absolute.replace(/^\.\//, "");
  return absolute;
}

function resolveFrom(fs: ShellFs, input: string | undefined, fallback = ""): string {
  if (!input) return fallback || displayPath(fs, fs.cwd);
  if (input === "~") return fs.home === "~" ? "~" : fs.home;
  if (input.startsWith("~/")) {
    return fs.home === "~" ? input : posixJoin(fs.home, input.slice(2));
  }
  if (input.startsWith("/")) return posixJoin(input);
  return posixJoin(displayPath(fs, fs.cwd), input);
}

function withAnswers(fs: ShellFs, answers: string): FileTree {
  return { ...fs.files, "answers.json": answers };
}

function fileAt(fs: ShellFs, answers: string, absolute: string): string | undefined {
  const rel = relFromHome(fs, absolute);
  if (rel === "answers.json") return answers;
  return withAnswers(fs, answers)[rel];
}

function dirExists(files: FileTree, rel: string): boolean {
  if (!rel) return true;
  if (files[rel] !== undefined) return false;
  const prefix = `${rel}/`;
  return Object.keys(files).some((path) => path === rel || path.startsWith(prefix));
}

function isDirEmpty(files: FileTree, rel: string): boolean {
  if (!rel) return Object.keys(files).length === 0;
  const prefix = `${rel}/`;
  return !Object.keys(files).some((path) => path === rel || path.startsWith(prefix));
}

function appFiles(files: FileTree, dirRel: string): FileTree {
  const tree: FileTree = {};
  const prefix = dirRel ? `${dirRel}/` : "";
  for (const [path, content] of Object.entries(files)) {
    if (path === "answers.json") continue;
    if (!prefix) {
      if (!path.includes("/")) tree[path] = content;
      continue;
    }
    if (path.startsWith(prefix)) tree[path.slice(prefix.length)] = content;
  }
  return tree;
}

function writeApp(files: FileTree, dirRel: string, tree: FileTree): FileTree {
  const next = { ...files };
  const prefix = dirRel ? `${dirRel}/` : "";
  for (const [path, content] of Object.entries(tree)) {
    next[`${prefix}${path}`] = content;
  }
  return next;
}

function loadLayers(
  ids: string[],
  answers: ResolvedAnswers,
  source: ShellSource,
  requireBase: boolean,
): Layer[] {
  const layers: Layer[] = [];
  for (const id of ids) {
    const layer = source.layers[id];
    if (!layer) continue;
    layers.push(buildLayer(layer, answers, source.catalog));
  }
  if (requireBase && !layers.some((layer) => layer.id === "base")) {
    throw new CliError("ANSWERS_INVALID", "Base template layer is missing");
  }
  return layers;
}

function planPayload(
  resolved: Extract<ReturnType<typeof resolveAnswers>, { ok: true }>,
  source: ShellSource,
): unknown {
  const tree = compose({
    blueprint: resolved.blueprint,
    layers: loadLayers(resolved.layers, resolved.answers, source, true),
  });
  return {
    files: fileList(tree),
    kind: resolved.blueprint.kind,
    layers: resolved.layers,
    omitted: resolved.omitted,
    packages: resolved.packages,
    standards: resolved.standards.map((entry) => ({
      id: entry.id,
      packages: entry.packages,
      rule: entry.rule,
      title: entry.title,
    })),
    warnings: resolved.warnings,
  };
}

type Parsed = {
  positionals: string[];
  values: {
    answers?: string;
    cwd?: string;
    "dry-run": boolean;
    "fix-hints": boolean;
    help: boolean;
    json: boolean;
    kind?: string;
    "link-workspace"?: string;
    "no-git": boolean;
    "no-install": boolean;
    preset?: string;
    yes: boolean;
  };
};

function parseCliArgs(argv: string[]): Parsed {
  const values: Parsed["values"] = {
    "dry-run": false,
    "fix-hints": false,
    help: false,
    json: false,
    "no-git": false,
    "no-install": false,
    yes: false,
  };
  const positionals: string[] = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]!;
    if (arg === "--") {
      positionals.push(...argv.slice(i + 1));
      break;
    }
    if (!arg.startsWith("--") || arg === "--") {
      positionals.push(arg);
      continue;
    }
    const body = arg.slice(2);
    const eq = body.indexOf("=");
    const name = eq >= 0 ? body.slice(0, eq) : body;
    const inline = eq >= 0 ? body.slice(eq + 1) : undefined;
    if (BOOL_FLAGS.has(name)) {
      if (inline !== undefined) throw new Error(`Option '--${name}' does not take an argument`);
      (values as Record<string, boolean | string | undefined>)[name] = true;
      continue;
    }
    if (STRING_FLAGS.has(name)) {
      const value = inline ?? argv[++i];
      if (value === undefined) throw new Error(`Option '--${name}' argument missing`);
      (values as Record<string, boolean | string | undefined>)[name] = value;
      continue;
    }
    throw new Error(
      `Unknown option '--${name}'. To specify a positional argument starting with a '-', place it at the end of the command after '--', as in '-- "--${name}"`,
    );
  }
  return { positionals, values };
}

export function tokenize(line: string): string[] {
  const tokens: string[] = [];
  let current = "";
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]!;
    if (quote) {
      if (ch === quote) quote = null;
      else current += ch;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === " " || ch === "\t") {
      if (current) tokens.push(current);
      current = "";
      continue;
    }
    current += ch;
  }
  if (current) tokens.push(current);
  return tokens;
}

export function wantsPrompt(line: string): boolean {
  const stripped = stripRunner(tokenize(line.trim()));
  if (!stripped.cli) return false;
  const argv = stripped.argv;
  if (argv[0] !== "init") return false;
  return !argv.includes("--answers") && !argv.includes("--yes") && !argv.includes("--preset") && !argv.includes("--help");
}

function stripRunner(tokens: string[]): { cli: boolean; argv: string[] } {
  if (tokens[0] === "pnpm" && tokens[1] === "dlx" && tokens[2] === "@eristack/cli") {
    return { argv: tokens.slice(3), cli: true };
  }
  if (tokens[0] === "npx" && tokens[1] === "@eristack/cli") {
    return { argv: tokens.slice(2), cli: true };
  }
  if (tokens[0] === "pnpm" && tokens[1] === "create" && tokens[2] === "eristack") {
    return { argv: ["init", ...tokens.slice(3)], cli: true };
  }
  if (tokens[0] === "eristack") return { argv: tokens.slice(1), cli: true };
  return { argv: tokens, cli: false };
}

function loadAnswersRaw(
  fs: ShellFs,
  world: ShellWorld,
  decisions: DecisionsDoc,
  values: { answers?: string; preset?: string },
  cwdAbs: string,
): unknown {
  if (values.answers) {
    const absolute = resolveFrom({ ...fs, cwd: relFromHome(fs, cwdAbs) }, values.answers);
    const text = fileAt(fs, world.answers, absolute);
    if (text === undefined) {
      throw new CliError("ANSWERS_INVALID", `ENOENT: no such file or directory, open '${absolute}'`);
    }
    return parseAnswersJson(text);
  }
  if (values.preset) return answersFromPreset(decisions, values.preset);
  throw new CliError(
    "ANSWERS_INVALID",
    "init/plan needs --answers or --preset when stdin is not a TTY",
  );
}

function planAdd(
  capability: string,
  cwdAbs: string,
  fs: ShellFs,
  world: ShellWorld,
  extraAnswers: unknown,
): {
  addedLayers: string[];
  capability: string;
  diff: string;
  dir: string;
  files: string[];
  layers: string[];
  message: string;
  noop: boolean;
  tree: FileTree;
  warnings: string[];
  writes: FileTree;
} {
  const dirRel = relFromHome(fs, cwdAbs);
  const currentFiles = appFiles(withAnswers(fs, world.answers), dirRel);
  const { decisions, standards } = world.rules;
  const currentAnswers = readBlueprintAnswers(currentFiles, decisions);
  const merged = mergeCapability(currentAnswers, capability, decisions, extraAnswers, {
    qaLayerExists: Boolean(world.source.layers.qa),
  });
  if (merged.alreadyPresent) {
    const resolved = resolveOrThrow(currentAnswers, decisions, standards);
    return {
      addedLayers: [],
      capability: merged.capability,
      diff: "",
      dir: cwdAbs,
      files: [],
      layers: resolved.layers,
      message: `${merged.capability} is already present`,
      noop: true,
      tree: currentFiles,
      warnings: resolved.warnings,
      writes: {},
    };
  }

  const resolved = resolveOrThrow(merged.answers, decisions, standards);
  const previous = resolveOrThrow(currentAnswers, decisions, standards);
  const addedIds = resolved.layers.filter((id) => !previous.layers.includes(id));
  if (addedIds.length === 0) {
    return {
      addedLayers: [],
      capability: merged.capability,
      diff: "",
      dir: cwdAbs,
      files: [],
      layers: resolved.layers,
      message: `${merged.capability} is already present`,
      noop: true,
      tree: currentFiles,
      warnings: resolved.warnings,
      writes: {},
    };
  }

  const expectedOld = compose({
    blueprint: previous.blueprint,
    layers: loadLayers(previous.layers, currentAnswers, world.source, true),
  });
  const planned = planAddOverlay({
    currentFiles,
    expectedOld,
    installedLayers: loadLayers(previous.layers, resolved.answers, world.source, true),
    newLayers: loadLayers(addedIds, resolved.answers, world.source, false),
    resolvedAnswers: resolved.answers,
    standards,
    warnings: resolved.warnings,
  });
  return {
    ...planned,
    capability: merged.capability,
    dir: cwdAbs,
    message: planned.noop ? `${merged.capability} is already present` : `Added ${merged.capability}`,
  };
}

async function runCli(
  argv: string[],
  fs: ShellFs,
  world: ShellWorld,
  io: ShellIo,
  ask: ShellAsk | null,
): Promise<ShellOk> {
  let json = argv.includes("--json");
  let next = fs;
  let initAnswers: Record<string, unknown> | null = null;
  let skippedHost = false;
  try {
    const parsed = parseCliArgs(argv);
    json = Boolean(parsed.values.json);
    const cwdAbs = parsed.values.cwd
      ? resolveFrom(fs, parsed.values.cwd)
      : displayPath(fs, fs.cwd);
    const command = parsed.positionals[0];

    if (parsed.values.help || !command) {
      io.stderr(usage());
      return { clear: false, code: command ? 0 : 1, fs: next, initAnswers, skippedHost };
    }

    const loaded = world.rules;

    if (command === "explain") {
      const id = parsed.positionals[1];
      if (!id) throw new CliError("EXPLAIN_UNKNOWN", "explain needs an id");
      const explained = explainId(id, loaded.decisions, loaded.standards);
      if (json) printJson(io, explained);
      else io.stdout(renderExplainText(explained));
      return { clear: false, code: 0, fs: next, initAnswers, skippedHost };
    }

    if (command === "doctor") {
      const files = appFiles(withAnswers(fs, world.answers), relFromHome(fs, cwdAbs));
      const report = runDoctor({
        catalog: world.source.catalog,
        files,
        fixHints: Boolean(parsed.values["fix-hints"]),
        standards: loaded.standards,
      });
      if (json) printJson(io, report);
      else io.stdout(renderDoctorText(report));
      return { clear: false, code: doctorExitCode(report), fs: next, initAnswers, skippedHost };
    }

    if (command === "questions") {
      const kind = parsed.values.kind ?? "erp";
      if (kind !== "erp") throw new CliError("ANSWERS_INVALID", `Unknown kind ${kind}`);
      io.stdout(renderQuestionsJson(loaded.decisions, loaded.standards));
      return { clear: false, code: 0, fs: next, initAnswers, skippedHost };
    }

    if (command === "add") {
      const capability = parsed.positionals[1];
      if (!capability) throw new CliError("ANSWERS_INVALID", "add needs a capability");
      const extraAnswers = parsed.values.answers
        ? loadAnswersRaw(fs, world, loaded.decisions, { answers: parsed.values.answers }, cwdAbs)
        : undefined;
      const addResult = planAdd(
        capability,
        cwdAbs,
        fs,
        world,
        extraAnswers,
      );
      if (!parsed.values["dry-run"] && !addResult.noop) {
        next = {
          ...fs,
          files: writeApp(fs.files, relFromHome(fs, cwdAbs), addResult.writes),
        };
      }
      const payload = {
        addedLayers: addResult.addedLayers,
        capability: addResult.capability,
        diff: addResult.diff,
        dir: addResult.dir,
        dryRun: Boolean(parsed.values["dry-run"]),
        files: addResult.files,
        layers: addResult.layers,
        message: addResult.message,
        noop: addResult.noop,
        warnings: addResult.warnings,
      };
      if (json) printJson(io, payload);
      else if (parsed.values["dry-run"]) {
        io.stdout(`${addResult.message}\n`);
        if (addResult.files.length > 0) {
          io.stdout(`${addResult.files.join("\n")}\n`);
          io.stdout(addResult.diff);
        }
      } else {
        io.stdout(`${addResult.message}\n`);
      }
      return { clear: false, code: 0, fs: next, initAnswers, skippedHost };
    }

    if (command === "plan" || command === "init") {
      const dirArg = command === "init" ? parsed.positionals[1] : undefined;
      const fallbackName = dirArg ? dirArg.split("/").filter(Boolean).at(-1) : undefined;
      const missingAnswers = !parsed.values.answers && !parsed.values.preset;
      let raw: unknown;
      if (missingAnswers && command === "init" && ask?.interactive && !parsed.values.yes) {
        raw = await promptAnswers({
          decisions: loaded.decisions,
          fallbackName,
          standards: loaded.standards,
          streams: { stdin: ask.stdin, stderr: io.stderr },
        });
      } else if (missingAnswers && parsed.values.yes) {
        raw = {};
      } else if (missingAnswers) {
        throw new CliError(
          "ANSWERS_INVALID",
          command === "init"
            ? "init needs --answers or --preset when stdin is not a TTY"
            : "plan needs --answers or --preset",
        );
      } else {
        raw = loadAnswersRaw(fs, world, loaded.decisions, parsed.values, cwdAbs);
      }
      const answers = normalizeAnswers(raw, loaded.decisions, {
        fallbackName,
        useDefaults:
          Boolean(parsed.values.yes) ||
          Boolean(parsed.values.preset) ||
          (missingAnswers && command === "init" && Boolean(ask?.interactive)),
      });
      const resolved = resolveAnswers(answers, loaded.decisions, loaded.standards);
      if (!resolved.ok) throw new CliError(resolved.code, resolved.reason);

      if (command === "plan") {
        printJson(io, planPayload(resolved, world.source));
        return { clear: false, code: 0, fs: next, initAnswers, skippedHost };
      }

      const targetAbs = dirArg
        ? resolveFrom(fs, dirArg)
        : posixJoin(displayPath(fs, fs.cwd), answers.project.name);
      const targetRel = relFromHome(fs, targetAbs);
      const tree = compose({
        blueprint: resolved.blueprint,
        layers: loadLayers(resolved.layers, resolved.answers, world.source, true),
      });
      const dryRun = Boolean(parsed.values["dry-run"]);
      if (!dryRun) {
        const disk = withAnswers(fs, world.answers);
        if (disk[targetRel] !== undefined) {
          throw new CliError("DIR_NOT_EMPTY", `${targetAbs} exists and is not a directory`);
        }
        if (!isDirEmpty(disk, targetRel) && dirExists(disk, targetRel)) {
          throw new CliError("DIR_NOT_EMPTY", `${targetAbs} is not empty`);
        }
        next = { cwd: targetRel, files: writeApp(fs.files, targetRel, tree), home: fs.home };
        skippedHost = true;
        if (
          missingAnswers &&
          ask?.interactive &&
          raw &&
          typeof raw === "object" &&
          !Array.isArray(raw)
        ) {
          initAnswers = raw as Record<string, unknown>;
        }
      }
      printJson(io, {
        dir: targetAbs,
        files: fileList(tree),
        layers: resolved.layers,
        warnings: resolved.warnings,
      });
      return { clear: false, code: 0, fs: next, initAnswers, skippedHost };
    }

    throw new CliError("ANSWERS_INVALID", `Unknown command ${command}`);
  } catch (error) {
    if (isCliError(error)) {
      return { clear: false, code: fail(io, json, error), fs: next, initAnswers, skippedHost };
    }
    const wrapped = new CliError(
      "ANSWERS_INVALID",
      error instanceof Error ? error.message : String(error),
    );
    return { clear: false, code: fail(io, json, wrapped), fs: next, initAnswers, skippedHost };
  }
}

function listDir(files: FileTree, dirRel: string): string[] {
  const names = new Set<string>();
  const prefix = dirRel ? `${dirRel}/` : "";
  for (const path of Object.keys(files)) {
    if (dirRel && path !== dirRel && !path.startsWith(prefix)) continue;
    const rest = dirRel ? path.slice(prefix.length) : path;
    if (!rest) continue;
    names.add(rest.split("/")[0]!);
  }
  return [...names].sort();
}

export function explainIds(rules: ShellRules): string[] {
  const ids = new Set<string>(["ids", "id-rule", "uuid-v7"]);
  for (const standard of rules.standards.standards) ids.add(standard.id);
  const menus = [
    ...rules.decisions.questions,
    ...rules.decisions.followUps,
    ...rules.decisions.questions.flatMap((question) => question.followUps ?? []),
  ];
  for (const menu of menus) {
    ids.add(menu.id);
    for (const option of menu.options) ids.add(`${menu.id}:${option.value}`);
  }
  for (const layer of LAYER_ORDER) {
    if (layer !== "fixture-package") ids.add(layer);
  }
  for (const code of CLI_ERROR_CODES) ids.add(code);
  return [...ids].sort();
}

export function completeLine(line: string, fs: ShellFs, world: ShellWorld): string | null {
  const endsWithSpace = /\s$/.test(line);
  const tokens = tokenize(line);
  const current = endsWithSpace ? "" : (tokens.at(-1) ?? "");
  const before = endsWithSpace ? tokens : tokens.slice(0, -1);
  const disk = withAnswers(fs, world.answers);
  let choices: string[] = [];

  if (before.length === 0) {
    choices = [...SHELL_COMMANDS];
  } else if (before[0] === "cat" || before[0] === "ls") {
    choices = listDir(disk, fs.cwd);
    if (fs.cwd) choices.push("..");
  } else if (
    before[0] === "eristack" ||
    (before[0] === "npx" && before[1] === "@eristack/cli") ||
    (before[0] === "pnpm" && before[1] === "dlx" && before[2] === "@eristack/cli")
  ) {
    const rest =
      before[0] === "eristack"
        ? before.slice(1)
        : before[0] === "npx"
          ? before.slice(2)
          : before.slice(3);
    if (rest.length === 0) choices = [...CLI_COMMANDS, "--help"];
    else if (rest[0] === "explain" && rest.length === 1) choices = explainIds(world.rules);
    else if (rest[0] === "add" && rest.length === 1) choices = [...ADD_CAPABILITIES];
    else if (current.startsWith("--answers") || rest.at(-1) === "--answers") {
      choices = listDir(disk, fs.cwd).filter((name) => name.endsWith(".json") || !name.includes("."));
    }
  } else if (before[0] === "pnpm" && before.length === 1) {
    choices = ["create", "dlx"];
  } else if (before[0] === "pnpm" && before[1] === "dlx" && before.length === 2) {
    choices = ["@eristack/cli"];
  } else if (before[0] === "pnpm" && before[1] === "create" && before.length === 2) {
    choices = ["eristack"];
  } else if (before[0] === "npx" && before.length === 1) {
    choices = ["@eristack/cli"];
  }

  const matches = choices.filter((item) => item.startsWith(current));
  if (matches.length !== 1) return null;
  const filled = [...before, matches[0]!].join(" ");
  return filled;
}

export function createPromptPipe(): PromptInput & {
  push: (line: string) => void;
  end: () => void;
} {
  const data: Array<(chunk: string) => void> = [];
  const enders: Array<() => void> = [];
  let ended = false;
  const queued: string[] = [];
  const flush = (chunk: string) => {
    if (data.length === 0) queued.push(chunk);
    else for (const listener of data) listener(chunk);
  };
  return {
    end() {
      ended = true;
      for (const listener of enders) listener();
    },
    on(event, listener) {
      if (event === "data") {
        data.push(listener as (chunk: string) => void);
        while (queued.length > 0) listener(queued.shift()!);
      }
      if (event === "end") enders.push(listener as () => void);
      return this;
    },
    push(line: string) {
      flush(`${line}\n`);
    },
    readableEnded: ended,
    resume() {
      return this;
    },
  };
}

function matchWhen(raw: Record<string, unknown>, when: Record<string, string | boolean>): boolean {
  for (const [key, expected] of Object.entries(when)) {
    if (key === "modulesIncludes") {
      if (typeof expected !== "string" || !Array.isArray(raw.modules) || !raw.modules.includes(expected)) {
        return false;
      }
      continue;
    }
    if (key === "modulesExcludes") {
      if (typeof expected !== "string" || (Array.isArray(raw.modules) && raw.modules.includes(expected))) {
        return false;
      }
      continue;
    }
    if (key === "signInIncludes") {
      if (typeof expected !== "string" || !Array.isArray(raw.signIn) || !raw.signIn.includes(expected)) {
        return false;
      }
      continue;
    }
    if (key === "costingPresent") {
      if (Boolean(expected) !== (raw.costing !== undefined)) return false;
      continue;
    }
    if (raw[key] !== expected) return false;
  }
  return true;
}

/** Lines that answer the real prompt with these picks, in the order the prompt asks. */
export function playLines(picks: Picks, rules: ShellRules): string[] {
  const payload = buildQuestions(rules.decisions, rules.standards);
  const raw: Record<string, unknown> = { archetype: "custom" };
  const lines: string[] = ["custom"];
  const answers: Record<string, unknown> = {
    authorization: picks.authorization,
    buildOrder: picks.buildOrder,
    deploy: picks.deploy,
    frontend: picks.frontend,
    gateway: picks.gateway,
    http: picks.http,
    modules: ["documents", ...MODULES.filter((id) => picks.modules.includes(id))],
    orm: picks.orm,
    sibling: picks.sibling,
    signIn: SIGN_INS.filter((id) => picks.signIn.includes(id)),
    tenancy: picks.tenancy,
  };

  const askFollowUps = (nested: typeof payload.followUps) => {
    for (const followUp of nested) {
      if (followUp.when && !matchWhen(raw, followUp.when)) continue;
      if (followUp.id === "costing") {
        raw.costing = picks.costing;
        lines.push(picks.costing);
      } else if (followUp.id === "oauthProviders") {
        raw.oauthProviders = ["google"];
        lines.push("google");
      } else if (followUp.id === "qa") {
        raw.qa = picks.qa;
        lines.push(picks.qa);
      }
    }
  };

  for (const question of payload.questions) {
    if (question.id === "archetype") {
      raw.archetype = "custom";
      continue;
    }
    if (question.id === "gateway" && raw.tenancy !== "schema-per-tenant") {
      raw.gateway = "none";
      continue;
    }
    if (question.id === "project") {
      lines.push(picks.name || DEFAULT_PICKS.name, "", "", "", "");
      raw.project = { name: picks.name || DEFAULT_PICKS.name };
      continue;
    }
    const value = answers[question.id];
    raw[question.id] = value;
    if (question.multi) {
      const list = Array.isArray(value) ? value.map(String) : [];
      lines.push(list.length === 0 ? "none" : list.join(","));
    } else {
      lines.push(String(value ?? ""));
    }
    const nested = [
      ...(question.followUps ?? []),
      ...payload.followUps.filter((followUp) => followUp.parent === question.id),
    ];
    askFollowUps(nested);
  }
  return lines;
}

export function picksFromAnswers(raw: Record<string, unknown>): Picks | null {
  const archetype = raw.archetype === undefined ? "custom" : raw.archetype;
  if (archetype !== "custom") return null;
  const project = raw.project && typeof raw.project === "object" && !Array.isArray(raw.project)
    ? (raw.project as Record<string, unknown>)
    : {};
  if (project.scope != null && project.scope !== "") return null;
  if (Array.isArray(project.extraLocales) && project.extraLocales.length > 0) return null;
  if (project.gitInit === false || project.install === false) return null;
  if (Array.isArray(raw.oauthProviders) && raw.oauthProviders.some((item) => item !== "google")) {
    return null;
  }
  const frontend = typeof raw.frontend === "string" ? raw.frontend : DEFAULT_PICKS.frontend;
  if (frontend !== "react" && frontend !== "api-only") return null;
  const modules = Array.isArray(raw.modules)
    ? raw.modules.map(String).filter((id) => (MODULES as readonly string[]).includes(id))
    : [];
  const signIn = Array.isArray(raw.signIn)
    ? raw.signIn.map(String).filter((id) => (SIGN_INS as readonly string[]).includes(id))
    : [];
  const name = typeof project.name === "string" && isProjectName(project.name)
    ? project.name
    : DEFAULT_PICKS.name;
  const qa = typeof raw.qa === "string" ? raw.qa : "none";
  if (qa !== "none" && qa !== "playwright") return null;
  return {
    authorization: typeof raw.authorization === "string" ? raw.authorization : DEFAULT_PICKS.authorization,
    buildOrder: typeof raw.buildOrder === "string" ? raw.buildOrder : DEFAULT_PICKS.buildOrder,
    costing: typeof raw.costing === "string" ? raw.costing : DEFAULT_PICKS.costing,
    deploy: typeof raw.deploy === "string" ? raw.deploy : DEFAULT_PICKS.deploy,
    frontend,
    gateway: typeof raw.gateway === "string" ? raw.gateway : DEFAULT_PICKS.gateway,
    http: typeof raw.http === "string" ? raw.http : DEFAULT_PICKS.http,
    modules,
    name,
    orm: typeof raw.orm === "string" ? raw.orm : DEFAULT_PICKS.orm,
    qa,
    sibling: typeof raw.sibling === "string" ? raw.sibling : DEFAULT_PICKS.sibling,
    signIn,
    tenancy: typeof raw.tenancy === "string" ? raw.tenancy : DEFAULT_PICKS.tenancy,
  };
}

export function nextAddCapability(fs: ShellFs, picks: Picks): string {
  let present = new Set<string>(["documents", ...picks.modules]);
  const dir = fs.cwd;
  const raw = fs.files[dir ? `${dir}/eristack.json` : "eristack.json"];
  if (raw) {
    try {
      const blueprint = JSON.parse(raw) as { answers?: { modules?: string[] } };
      present = new Set(blueprint.answers?.modules ?? []);
    } catch {
      // Keep the menu modules when the file cannot be read.
    }
  }
  if (!present.has("accounting")) return "accounting";
  for (const id of ADD_CAPABILITIES) {
    if (id === "documents" || id === "accounting") continue;
    if (id === "qa") continue;
    if (MODULES.includes(id as (typeof MODULES)[number]) && !present.has(id)) return id;
  }
  return "accounting";
}

export function explainButtonId(rules: ShellRules): string {
  try {
    explainId("money-strings", rules.decisions, rules.standards);
    return "money-strings";
  } catch {
    return "multi-currency-money";
  }
}

export async function runShellLine(
  line: string,
  fs: ShellFs,
  world: ShellWorld,
  io: ShellIo,
  ask: ShellAsk | null = null,
  copy: ShellCopy = DEFAULT_COPY,
): Promise<ShellOk> {
  const trimmed = line.trim();
  const idle: ShellOk = { clear: false, code: 0, fs, initAnswers: null, skippedHost: false };
  if (!trimmed) return idle;
  const tokens = tokenize(trimmed);
  const disk = withAnswers(fs, world.answers);

  if (tokens[0] === "clear") return { ...idle, clear: true };
  if (tokens[0] === "pwd") {
    io.stdout(`${displayPath(fs, fs.cwd)}\n`);
    return idle;
  }
  if (tokens[0] === "ls") {
    const target = tokens[1] ? relFromHome(fs, resolveFrom(fs, tokens[1])) : fs.cwd;
    if (disk[target] !== undefined) {
      io.stdout(`${tokens[1] ?? target}\n`);
      return idle;
    }
    if (target && !dirExists(disk, target) && target !== fs.cwd) {
      io.stderr(copy.missingFile("ls", tokens[1]!));
      return { ...idle, code: 1 };
    }
    const names = listDir(disk, target);
    if (names.length > 0) io.stdout(`${names.join("\n")}\n`);
    return idle;
  }
  if (tokens[0] === "cat") {
    if (!tokens[1]) {
      io.stderr(copy.missingCat.endsWith("\n") ? copy.missingCat : `${copy.missingCat}\n`);
      return { ...idle, code: 1 };
    }
    const text = fileAt(fs, world.answers, resolveFrom(fs, tokens[1]));
    if (text === undefined) {
      io.stderr(copy.missingFile("cat", tokens[1]));
      return { ...idle, code: 1 };
    }
    io.stdout(text.endsWith("\n") ? text : `${text}\n`);
    return idle;
  }
  if (tokens[0] === "help") {
    io.stdout(usage());
    io.stdout(copy.helpShell.endsWith("\n") ? copy.helpShell : `${copy.helpShell}\n`);
    return idle;
  }

  const stripped = stripRunner(tokens);
  if (!stripped.cli) {
    io.stderr(copy.notFound(tokens[0]!));
    return { ...idle, code: 127 };
  }
  return runCli(stripped.argv, fs, world, io, ask);
}
