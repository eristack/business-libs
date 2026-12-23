#!/usr/bin/env node
import path from "node:path";
import type { Readable } from "node:stream";
import { parseArgs } from "node:util";
import {
  answersFromPreset,
  CliError,
  doctorExitCode,
  errorEnvelope,
  explainId,
  isCliError,
  normalizeAnswers,
  parseAnswersJson,
  renderDoctorText,
  renderExplainText,
  renderQuestionsJson,
  resolveAnswers,
  runDoctor,
  stableStringify,
} from "./core/index.js";
import { fileList } from "./core/compose.js";
import { compose } from "./core/compose.js";
import type { ResolveOk } from "./core/types.js";
import {
  isInteractive,
  loadCatalog,
  loadStandards,
  loadTemplateLayers,
  promptAnswers,
  readAppFiles,
  readText,
  resolveTargetDir,
  runAdd,
  runInit,
} from "./node/index.js";

export type CliIo = {
  stdout: (text: string) => void;
  stderr: (text: string) => void;
  cwd: () => string;
  interactive: () => boolean;
  stdin?: () => Readable;
};

const defaultIo: CliIo = {
  cwd: () => process.cwd(),
  interactive: isInteractive,
  stdin: () => process.stdin,
  stderr: (text) => {
    process.stderr.write(text);
  },
  stdout: (text) => {
    process.stdout.write(text);
  },
};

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

function printJson(io: CliIo, value: unknown): void {
  io.stdout(stableStringify(value));
}

function fail(io: CliIo, json: boolean, error: CliError): number {
  if (json) {
    printJson(io, errorEnvelope(error));
  } else {
    io.stderr(`${error.code}: ${error.reason}\n`);
  }
  return 1;
}

function loadAnswersRaw(
  decisions: ReturnType<typeof loadStandards>["decisions"],
  values: {
    answers?: string;
    preset?: string;
  },
  cwd: string,
): unknown {
  if (values.answers) {
    return parseAnswersJson(readText(path.resolve(cwd, values.answers)));
  }
  if (values.preset) {
    return answersFromPreset(decisions, values.preset);
  }
  throw new CliError(
    "ANSWERS_INVALID",
    "init/plan needs --answers or --preset when stdin is not a TTY",
  );
}

function planPayload(resolved: ResolveOk): unknown {
  const tree = compose({
    blueprint: resolved.blueprint,
    layers: loadTemplateLayers(resolved.layers, resolved.answers),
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

export async function runCli(
  argv: string[],
  io: CliIo = defaultIo,
): Promise<number> {
  let json = argv.includes("--json");
  try {
    const parsed = parseArgs({
      allowPositionals: true,
      args: argv,
      options: {
        answers: { type: "string" },
        cwd: { type: "string" },
        "dry-run": { type: "boolean", default: false },
        "fix-hints": { type: "boolean", default: false },
        help: { type: "boolean", default: false },
        json: { type: "boolean", default: false },
        kind: { type: "string" },
        "no-git": { type: "boolean", default: false },
        "no-install": { type: "boolean", default: false },
        "link-workspace": { type: "string" },
        preset: { type: "string" },
        yes: { type: "boolean", default: false },
      },
    });
    json = Boolean(parsed.values.json);
    const cwd = parsed.values.cwd
      ? path.resolve(io.cwd(), parsed.values.cwd)
      : io.cwd();
    const command = parsed.positionals[0];

    if (parsed.values.help || !command) {
      io.stderr(usage());
      return command ? 0 : 1;
    }

    const loaded = loadStandards();

    if (command === "explain") {
      const id = parsed.positionals[1];
      if (!id) {
        throw new CliError("EXPLAIN_UNKNOWN", "explain needs an id");
      }
      const explained = explainId(id, loaded.decisions, loaded.standards);
      if (json) printJson(io, explained);
      else io.stdout(renderExplainText(explained));
      return 0;
    }

    if (command === "doctor") {
      const report = runDoctor({
        catalog: loadCatalog(),
        files: readAppFiles(cwd),
        fixHints: Boolean(parsed.values["fix-hints"]),
        standards: loaded.standards,
      });
      if (json) printJson(io, report);
      else io.stdout(renderDoctorText(report));
      return doctorExitCode(report);
    }

    if (command === "questions") {
      const kind = parsed.values.kind ?? "erp";
      if (kind !== "erp") {
        throw new CliError("ANSWERS_INVALID", `Unknown kind ${kind}`);
      }
      if (json) {
        io.stdout(renderQuestionsJson(loaded.decisions, loaded.standards));
      } else {
        io.stdout(renderQuestionsJson(loaded.decisions, loaded.standards));
      }
      return 0;
    }

    if (command === "add") {
      const capability = parsed.positionals[1];
      if (!capability) {
        throw new CliError("ANSWERS_INVALID", "add needs a capability");
      }
      const extraAnswers = parsed.values.answers
        ? parseAnswersJson(readText(path.resolve(cwd, parsed.values.answers)))
        : undefined;
      const addResult = runAdd({
        capability,
        cwd,
        decisions: loaded.decisions,
        dryRun: Boolean(parsed.values["dry-run"]),
        extraAnswers,
        linkWorkspace: parsed.values["link-workspace"]
          ? path.resolve(cwd, parsed.values["link-workspace"])
          : undefined,
        noInstall: Boolean(parsed.values["no-install"]),
        standards: loaded.standards,
      });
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
      return 0;
    }

    if (command === "plan" || command === "init") {
      const dirArg = command === "init" ? parsed.positionals[1] : undefined;
      const fallbackName = dirArg ? path.basename(path.resolve(cwd, dirArg)) : undefined;
      const missingAnswers = !parsed.values.answers && !parsed.values.preset;
      let raw: unknown;
      if (missingAnswers && command === "init" && io.interactive() && !parsed.values.yes) {
        raw = await promptAnswers({
          decisions: loaded.decisions,
          fallbackName,
          standards: loaded.standards,
          streams: { stdin: io.stdin?.() ?? process.stdin, stderr: io.stderr },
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
        raw = loadAnswersRaw(
          loaded.decisions,
          {
            answers: parsed.values.answers,
            preset: parsed.values.preset,
          },
          cwd,
        );
      }
      const answers = normalizeAnswers(raw, loaded.decisions, {
        fallbackName,
        useDefaults:
          Boolean(parsed.values.yes) ||
          Boolean(parsed.values.preset) ||
          (missingAnswers && command === "init" && io.interactive()),
      });
      const resolved = resolveAnswers(answers, loaded.decisions, loaded.standards);
      if (!resolved.ok) {
        throw new CliError(resolved.code, resolved.reason);
      }

      if (command === "plan") {
        const payload = planPayload(resolved);
        if (json) printJson(io, payload);
        else printJson(io, payload);
        return 0;
      }

      const targetDir = resolveTargetDir(cwd, dirArg, answers.project.name);
      const initResult = runInit({
        answers,
        decisions: loaded.decisions,
        dryRun: Boolean(parsed.values["dry-run"]),
        noGit: Boolean(parsed.values["no-git"]),
        noInstall: Boolean(parsed.values["no-install"]),
        linkWorkspace: parsed.values["link-workspace"]
          ? path.resolve(cwd, parsed.values["link-workspace"])
          : undefined,
        standards: loaded.standards,
        targetDir,
      });
      const payload = {
        dir: initResult.dir,
        files: initResult.files,
        layers: initResult.layers,
        warnings: initResult.warnings,
      };
      if (json) printJson(io, payload);
      else printJson(io, payload);
      return 0;
    }

    throw new CliError("ANSWERS_INVALID", `Unknown command ${command}`);
  } catch (error) {
    if (isCliError(error)) return fail(io, json, error);
    const wrapped = new CliError(
      "ANSWERS_INVALID",
      error instanceof Error ? error.message : String(error),
    );
    return fail(io, json, wrapped);
  }
}

const entry = process.argv[1];
if (entry && path.basename(entry).startsWith("cli.")) {
  void runCli(process.argv.slice(2)).then((code) => {
    // process.exit() would cut off long output that a pipe has not read yet.
    process.exitCode = code;
    process.stdin.destroy();
  });
}
