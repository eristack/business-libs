import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { afterEach, describe, expect, it } from "vitest";
import { runCli, type CliIo } from "../src/cli.js";

const dirs: string[] = [];

afterEach(() => {
  while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true });
});

function interactiveIo(
  cwd: string,
  lines: string[],
): CliIo & { stdoutText: string; stderrText: string } {
  const stdin = Readable.from([`${lines.join("\n")}\n`]);
  const io = {
    cwd: () => cwd,
    interactive: () => true,
    stdin: () => stdin,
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

const defaultPromptLines = [
  "", // archetype
  "", // http
  "", // orm
  "", // sibling
  "", // tenancy (single; gateway skipped)
  "", // frontend
  "", // buildOrder
  "", // modules
  "", // signIn
  "", // authorization
  "", // deploy
  "", // project.name (dir fallback)
  "", // scope
  "", // extraLocales
  "", // gitInit
  "", // install
];

describe("interactive init prompts", () => {
  it("asks offered questions on a TTY and accepts defaults", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "eristack-prompt-"));
    dirs.push(dir);
    const io = interactiveIo(dir, defaultPromptLines);
    const code = await runCli(
      ["init", "prompt-app", "--json", "--dry-run", "--no-install", "--no-git"],
      io,
    );
    expect(code).toBe(0);
    expect(io.stderrText).toContain("Interactive init");
    expect(io.stderrText).toContain("Which HTTP framework?");
    expect(io.stderrText).toContain("express — Express");
    expect(io.stderrText).not.toContain("inventory-accounting");
    const parsed = JSON.parse(io.stdoutText) as { files: string[]; layers: string[] };
    expect(parsed.files).toContain("eristack.json");
    expect(parsed.layers).toContain("http-express");
  });

  it("rejects an unoffered option and shows the resolver reason", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "eristack-prompt-reject-"));
    dirs.push(dir);
    const io = interactiveIo(dir, [
      "inventory-accounting",
      ...defaultPromptLines,
    ]);
    const code = await runCli(
      ["init", "prompt-app", "--json", "--dry-run", "--no-install", "--no-git"],
      io,
    );
    expect(code).toBe(0);
    expect(io.stderrText).toContain("not offered in this CLI version");
  });

  it("re-asks after a constraint rejection and prints the resolver reason", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "eristack-prompt-constraint-"));
    dirs.push(dir);
    const io = interactiveIo(dir, [
      "", // archetype
      "", // http
      "", // orm
      "", // sibling
      "schema-per-tenant",
      "vercel", // gateway
      "", // frontend
      "", // buildOrder
      "", // modules
      "", // signIn
      "", // authorization
      "node", // deploy conflicts with gateway vercel
      "vercel",
      "",
      "",
      "",
      "",
      "",
    ]);
    const code = await runCli(
      ["init", "prompt-app", "--json", "--dry-run", "--no-install", "--no-git"],
      io,
    );
    expect(code).toBe(0);
    expect(io.stderrText).toMatch(
      /Vercel gateway (project )?requires deploy( target)? vercel/,
    );
    const parsed = JSON.parse(io.stdoutText) as { layers: string[] };
    expect(parsed.layers).toContain("gateway-vercel");
    expect(parsed.layers).toContain("deploy-vercel");
  });

  it("fails with ANSWERS_INVALID when init is non-interactive and answers are missing", async () => {
    const io = {
      cwd: () => process.cwd(),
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
    const code = await runCli(["init", "prompt-app", "--json"], io);
    expect(code).toBe(1);
    const parsed = JSON.parse(io.stdoutText) as {
      error: { code: string; reason: string };
    };
    expect(parsed.error.code).toBe("ANSWERS_INVALID");
    expect(parsed.error.reason).toContain("not a TTY");
  });
});
