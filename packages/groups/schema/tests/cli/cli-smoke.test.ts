import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const cliPath = path.join(pkgRoot, "dist/cli.js");

describe("eristack-schema dist CLI smoke", () => {
  it.skipIf(!existsSync(cliPath))("runs --version after build", () => {
    const result = spawnSync(process.execPath, [cliPath, "--version"], { encoding: "utf8" });
    expect(result.status).toBe(0);
    expect(result.stdout.trim()).toMatch(/^\d+\.\d+\.\d+/);
  });
});