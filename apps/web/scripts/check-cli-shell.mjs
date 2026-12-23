// Hold src/lib/cli/shell.ts to the real CLI stdout. Paths in JSON `dir` may differ
// only when the shell home is not the same folder; this script uses one folder for both.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LAYER_ORDER } from "@eristack/cli";
import {
  loadCatalog,
  loadStandards,
  readLayerSource,
  templateLayerExists,
} from "@eristack/cli/node";
import { answersOf, DEFAULT_PICKS } from "../src/lib/cli/picks.ts";
import { emptyFs, runShellLine } from "../src/lib/cli/shell.ts";

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repo = path.resolve(web, "../..");
const cliJs = path.join(repo, "packages/infrastructure/cli/dist/cli.js");
const started = Date.now();
const problems = [];

const rules = loadStandards();
const source = {
  catalog: loadCatalog(),
  layers: Object.fromEntries(
    LAYER_ORDER.filter((id) => templateLayerExists(id)).map((id) => [id, readLayerSource(id)]),
  ),
};
const answers = `${JSON.stringify(answersOf(DEFAULT_PICKS), null, 2)}\n`;

function real(cwd, args, extra = []) {
  // The CLI calls process.exit, which can cut a piped stdout. Write to files instead.
  const stamp = `${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const outFile = path.join(os.tmpdir(), `cli-shell-${stamp}.out`);
  const errFile = path.join(os.tmpdir(), `cli-shell-${stamp}.err`);
  const out = fs.openSync(outFile, "w");
  const err = fs.openSync(errFile, "w");
  const result = spawnSync(process.execPath, [cliJs, ...args, ...extra], {
    cwd,
    stdio: ["ignore", out, err],
  });
  fs.closeSync(out);
  fs.closeSync(err);
  const captured = {
    code: result.status ?? 1,
    stderr: fs.readFileSync(errFile, "utf8"),
    stdout: fs.readFileSync(outFile, "utf8"),
  };
  fs.rmSync(outFile, { force: true });
  fs.rmSync(errFile, { force: true });
  return captured;
}

async function shell(fs, args) {
  let stdout = "";
  let stderr = "";
  const world = { answers, rules, source };
  const result = await runShellLine(`eristack ${args.join(" ")}`, fs, world, {
    stderr: (text) => {
      stderr += text;
    },
    stdout: (text) => {
      stdout += text;
    },
  });
  return { code: result.code, fs: result.fs, stderr, stdout };
}

function stripDir(text) {
  return text.replace(/"dir": "[^"]*"/g, '"dir": "<dir>"');
}

function same(name, left, right, { paths = false } = {}) {
  const a = paths ? stripDir(left) : left;
  const b = paths ? stripDir(right) : right;
  if (a !== b) {
    problems.push(`${name}: stdout differs\n--- shell ---\n${a}\n--- cli ---\n${b}`);
  }
}

const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "cli-shell-")));
try {
  fs.writeFileSync(path.join(root, "answers.json"), answers);
  let fsState = emptyFs(root);

  {
    const cli = real(root, ["--help"]);
    const ours = await shell(fsState, ["--help"]);
    if (cli.stdout !== ours.stdout) problems.push("--help: stdout should stay empty");
    if (cli.stderr !== ours.stderr) problems.push(`--help: stderr differs\n${ours.stderr}\n${cli.stderr}`);
  }

  {
    const cli = real(root, ["questions", "--kind", "erp", "--json"]);
    const ours = await shell(fsState, ["questions", "--kind", "erp", "--json"]);
    same("questions --json", ours.stdout, cli.stdout);
  }

  {
    const cli = real(root, ["plan", "--answers", "answers.json", "--json"]);
    const ours = await shell(fsState, ["plan", "--answers", "answers.json", "--json"]);
    same("plan --json", ours.stdout, cli.stdout);
  }

  {
    const cli = real(root, ["init", "dry-app", "--answers", "answers.json", "--dry-run", "--json"], [
      "--no-install",
      "--no-git",
    ]);
    const ours = await shell(fsState, ["init", "dry-app", "--answers", "answers.json", "--dry-run", "--json"]);
    same("init --dry-run --json", ours.stdout, cli.stdout, { paths: true });
    const cliFiles = JSON.parse(cli.stdout).files;
    const ourFiles = JSON.parse(ours.stdout).files;
    if (JSON.stringify(cliFiles) !== JSON.stringify(ourFiles)) {
      problems.push("init --dry-run --json: file list differs");
    }
  }

  {
    const cli = real(root, ["init", DEFAULT_PICKS.name, "--answers", "answers.json", "--json"], [
      "--no-install",
      "--no-git",
    ]);
    const ours = await shell(fsState, ["init", DEFAULT_PICKS.name, "--answers", "answers.json", "--json"]);
    fsState = ours.fs;
    same("init --json", ours.stdout, cli.stdout, { paths: true });
    const cliFiles = JSON.parse(cli.stdout).files;
    const ourFiles = JSON.parse(ours.stdout).files;
    if (JSON.stringify(cliFiles) !== JSON.stringify(ourFiles)) {
      problems.push("init --json: file list differs");
    }
  }

  const appDir = path.join(root, DEFAULT_PICKS.name);
  const appFs = { ...fsState, cwd: DEFAULT_PICKS.name };

  for (const id of ["multi-currency-money", "http", "module-accounting"]) {
    const cli = real(root, ["explain", id]);
    const ours = await shell(fsState, ["explain", id]);
    same(`explain ${id}`, ours.stdout, cli.stdout);
  }

  {
    const cli = real(appDir, ["doctor", "--json"]);
    const ours = await shell(appFs, ["doctor", "--json"]);
    same("doctor --json", ours.stdout, cli.stdout);
  }

  {
    const cli = real(appDir, ["doctor"]);
    const ours = await shell(appFs, ["doctor"]);
    same("doctor text", ours.stdout, cli.stdout);
  }

  {
    const cli = real(appDir, ["add", "accounting", "--dry-run"], ["--no-install"]);
    const ours = await shell(appFs, ["add", "accounting", "--dry-run"]);
    same("add accounting --dry-run", ours.stdout, cli.stdout);
  }

  {
    const cli = real(root, ["explain", "not-a-real-id"]);
    const ours = await shell(fsState, ["explain", "not-a-real-id"]);
    if (cli.stderr !== ours.stderr) {
      problems.push(`unknown id: stderr differs\n${ours.stderr}\n${cli.stderr}`);
    }
  }

  {
    fs.writeFileSync(path.join(root, "bad.json"), "{");
    const badFs = { ...emptyFs(root), files: { "bad.json": "{" } };
    const cli = real(root, ["plan", "--answers", "bad.json"]);
    const ours = await shell(badFs, ["plan", "--answers", "bad.json"]);
    if (cli.stderr !== ours.stderr) {
      problems.push(`refused answers: stderr differs\n${ours.stderr}\n${cli.stderr}`);
    }
  }
} finally {
  fs.rmSync(root, { force: true, recursive: true });
}

if (Date.now() - started > 20_000) problems.push("check took longer than 20 seconds");

if (problems.length > 0) {
  console.error(problems.join("\n\n"));
  process.exit(1);
}
console.log("cli shell: OK");
console.log(
  "Allowed differences: init JSON `dir` is compared after replacing the path, because the real CLI prints an absolute folder and a browser session may print ~/. Other stdout and stderr must match. `--no-install --no-git` are passed to the real CLI only.",
);
