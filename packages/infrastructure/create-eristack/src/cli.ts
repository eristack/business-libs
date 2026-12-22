#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

function resolveCliBin(): string {
  const require = createRequire(import.meta.url);
  try {
    const pkgJson = require.resolve("@eristack/cli/package.json");
    return path.join(path.dirname(pkgJson), "dist", "cli.js");
  } catch {
    const here = path.dirname(fileURLToPath(import.meta.url));
    return path.resolve(here, "../../cli/dist/cli.js");
  }
}

export function initArgv(argv: string[]): string[] {
  if (argv[0] === "init") return argv;
  return ["init", ...argv];
}

export function runCreateEristack(argv: string[] = process.argv.slice(2)): number {
  const cliJs = resolveCliBin();
  const result = spawnSync(process.execPath, [cliJs, ...initArgv(argv)], {
    stdio: "inherit",
  });
  if (result.error) {
    process.stderr.write(
      `ANSWERS_INVALID: could not run @eristack/cli (${result.error.message})\n`,
    );
    return 1;
  }
  return result.status ?? 1;
}

const entry = process.argv[1];
if (entry && path.basename(entry).startsWith("cli.")) {
  process.exit(runCreateEristack());
}
