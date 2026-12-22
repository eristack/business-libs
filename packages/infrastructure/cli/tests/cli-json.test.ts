import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { runCli, type CliIo } from "../src/cli.js";
import { loadFixtureStandards } from "./helpers.js";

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

describe("cli json", () => {
  it("prints parseable questions JSON on stdout only", async () => {
    const io = captureIo(process.cwd());
    const code = await runCli(["questions", "--kind", "erp", "--json"], io);
    expect(code).toBe(0);
    expect(io.stderrText).toBe("");
    const parsed = JSON.parse(io.stdoutText) as { questions: unknown[] };
    expect(parsed.questions).toHaveLength(13);
  });

  it("plans the minimal example without writing files", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "eristack-plan-"));
    dirs.push(dir);
    const { decisions } = loadFixtureStandards();
    const example = decisions.examples.find(
      (item) => item.id === "minimal-api-express-drizzle",
    );
    const answersPath = path.join(dir, "answers.json");
    writeFileSync(answersPath, `${JSON.stringify(example!.answers, null, 2)}\n`);
    const io = captureIo(dir);
    const code = await runCli(
      ["plan", "--answers", answersPath, "--json"],
      io,
    );
    expect(code).toBe(0);
    const parsed = JSON.parse(io.stdoutText) as { layers: string[]; files: string[] };
    expect(parsed.layers).toContain("http-express");
    expect(parsed.files).toContain("eristack.json");
  });

  it("inits a fixture tree and rejects a non-empty directory", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "eristack-init-"));
    dirs.push(dir);
    const { decisions } = loadFixtureStandards();
    const example = decisions.examples.find(
      (item) => item.id === "minimal-api-express-drizzle",
    );
    const answersPath = path.join(dir, "answers.json");
    writeFileSync(answersPath, `${JSON.stringify(example!.answers, null, 2)}\n`);
    const target = path.join(dir, "app");
    const io = captureIo(dir);
    const code = await runCli(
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
      io,
    );
    expect(code).toBe(0);
    const parsed = JSON.parse(io.stdoutText) as { files: string[] };
    expect(parsed.files).toContain("AGENTS.md");
    expect(parsed.files).toContain("packages/domain/src/documents.ts");
    expect(readFileSync(path.join(target, "eristack.json"), "utf8")).toContain(
      "minimal-api",
    );

    const again = captureIo(dir);
    const conflict = await runCli(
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
      again,
    );
    expect(conflict).toBe(1);
    const error = JSON.parse(again.stdoutText) as { error: { code: string } };
    expect(error.error.code).toBe("DIR_NOT_EMPTY");
  });

  it("returns ANSWERS_INVALID when non-interactive and answers are missing", async () => {
    const io = captureIo(process.cwd());
    const code = await runCli(["plan", "--json"], io);
    expect(code).toBe(1);
    const parsed = JSON.parse(io.stdoutText) as { error: { code: string } };
    expect(parsed.error.code).toBe("ANSWERS_INVALID");
  });

  it("returns CONSTRAINT_VIOLATED for the conflicting example", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "eristack-conflict-"));
    dirs.push(dir);
    const { decisions } = loadFixtureStandards();
    const example = decisions.examples.find(
      (item) => item.id === "conflict-gateway-without-tenancy",
    );
    const answersPath = path.join(dir, "answers.json");
    writeFileSync(answersPath, `${JSON.stringify(example!.answers, null, 2)}\n`);
    const io = captureIo(dir);
    const code = await runCli(["plan", "--answers", answersPath, "--json"], io);
    expect(code).toBe(1);
    const parsed = JSON.parse(io.stdoutText) as {
      error: { code: string; reason: string };
    };
    expect(parsed.error.code).toBe("CONSTRAINT_VIOLATED");
    expect(parsed.error.reason).toBe(example?.expect.reason);
  });
});
