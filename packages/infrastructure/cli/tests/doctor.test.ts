import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { runCli, type CliIo } from "../src/cli.js";
import { compose } from "../src/core/compose.js";
import { DOCTOR_CHECKS, runDoctor } from "../src/core/doctor.js";
import { resolveOrThrow } from "../src/core/resolve.js";
import type { FileTree } from "../src/core/types.js";
import { readAppFiles } from "../src/node/doctor.js";
import { loadCatalog, loadTemplateLayers } from "../src/node/templates.js";
import { loadFixtureStandards, resolveExample } from "./helpers.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const matrix = JSON.parse(
  readFileSync(path.join(here, "matrix.answers.json"), "utf8"),
) as {
  cells: Array<{ id: string; answers: Record<string, unknown> }>;
};
const fixturesRoot = path.join(here, "fixtures/doctor");
const dirs: string[] = [];

afterEach(() => {
  while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true });
});

function captureIo(cwd: string): CliIo & { stdoutText: string; stderrText: string } {
  const io = {
    cwd: () => cwd,
    interactive: () => false,
    stderrText: "",
    stdoutText: "",
    stderr(text: string) {
      io.stderrText += text;
    },
    stdout(text: string) {
      io.stdoutText += text;
    },
  };
  return io;
}

function loadFixtureTree(checkId: string): FileTree {
  const root = path.join(fixturesRoot, checkId);
  const files: FileTree = {};
  const walk = (prefix: string) => {
    const dir = prefix ? path.join(root, prefix) : root;
    for (const entry of readdirSync(dir).sort()) {
      const relative = prefix ? `${prefix}/${entry}` : entry;
      const absolute = path.join(root, relative);
      if (statSync(absolute).isDirectory()) walk(relative);
      else files[relative] = readFileSync(absolute, "utf8");
    }
  };
  walk("");
  return files;
}

function doctorOn(files: FileTree) {
  const { standards } = loadFixtureStandards();
  return runDoctor({
    catalog: loadCatalog(),
    files,
    standards,
  });
}

describe("doctor fixtures", () => {
  it("ships a broken fixture for every implemented check", () => {
    const dirsOnDisk = readdirSync(fixturesRoot).sort();
    expect(dirsOnDisk).toEqual([...DOCTOR_CHECKS].sort());
  });

  for (const checkId of DOCTOR_CHECKS) {
    it(`catches ${checkId}`, () => {
      const report = doctorOn(loadFixtureTree(checkId));
      expect(report.findings.some((item) => item.check === checkId)).toBe(true);
      const hit = report.findings.find((item) => item.check === checkId);
      expect(hit?.standardId).toBeTruthy();
      expect(hit?.skill.startsWith("@eristack/")).toBe(true);
      expect(hit?.file).toBeTruthy();
      expect(hit?.message).toBeTruthy();
    });
  }
});

describe("doctor on generated apps", () => {
  it("reports zero errors on init of the minimal answers", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "eristack-doctor-"));
    dirs.push(dir);
    const { decisions } = loadFixtureStandards();
    const example = decisions.examples.find(
      (item) => item.id === "minimal-api-express-drizzle",
    );
    const answersPath = path.join(dir, "answers.json");
    const { writeFileSync } = await import("node:fs");
    writeFileSync(answersPath, `${JSON.stringify(example!.answers, null, 2)}\n`);
    const target = path.join(dir, "app");
    const initIo = captureIo(dir);
    const initCode = await runCli(
      [
        "init",
        target,
        "--answers",
        answersPath,
        "--yes",
        "--json",
        "--no-install",
        "--no-git",
      ],
      initIo,
    );
    expect(initCode).toBe(0);
    const report = doctorOn(readAppFiles(target));
    expect(report.errors).toBe(0);
  });

  it("reports zero errors on every phase 2/3 matrix cell composed in memory", () => {
    const { decisions, standards } = loadFixtureStandards();
    for (const cell of matrix.cells) {
      const answers = resolveExample(
        { ...decisions, examples: [{ id: cell.id, title: cell.id, answers: cell.answers, expect: { ok: true } }] },
        cell.id,
      );
      const resolved = resolveOrThrow(answers, decisions, standards);
      const tree = compose({
        blueprint: resolved.blueprint,
        layers: loadTemplateLayers(resolved.layers, resolved.answers),
      });
      const report = doctorOn(tree);
      expect(report.errors, `${cell.id}: ${JSON.stringify(report.findings.filter((item) => item.severity === "error"))}`).toBe(0);
    }
  });
});

describe("doctor cli", () => {
  it("prints JSON only and exits 1 on a broken fixture", async () => {
    const fixture = path.join(fixturesRoot, "float-money");
    const io = captureIo(fixture);
    const code = await runCli(["doctor", "--json"], io);
    expect(code).toBe(1);
    const parsed = JSON.parse(io.stdoutText) as { errors: number; findings: unknown[] };
    expect(parsed.errors).toBeGreaterThan(0);
    expect(io.stderrText).toBe("");
  });

  it("explain --json prints the standard payload", async () => {
    const io = captureIo(process.cwd());
    const code = await runCli(["explain", "multi-currency", "--json"], io);
    expect(code).toBe(0);
    const parsed = JSON.parse(io.stdoutText) as { id: string };
    expect(parsed.id).toBe("multi-currency-money");
  });
});
