#!/usr/bin/env node
import { paritySiblings } from "./parity-siblings.js";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadSchemaConfig } from "./db/config-load.js";
import { resolveConfigModulePath } from "./db/import-specifier.js";
import { describeTable } from "./db/describe.js";
import { loadDefinitionIr } from "./db/definition-load.js";
import { runCheck, runGenerate } from "./db/generate-runner.js";
import { comparePostgresSchemas } from "./db/parity/compare-postgres.js";
import { resolveRelations } from "./db/relations.js";
import { discoverSchemaConfigPaths } from "./db/workspace.js";

const require = createRequire(import.meta.url);
const pkgVersion = require("../package.json").version as string;

function usage(): void {
  process.stdout.write(`eristack-schema — @eristack/schema codegen CLI

Usage:
  eristack-schema generate [--cwd dir] [--config file]
  eristack-schema check [--cwd dir] [--config file]
  eristack-schema check --workspace [--root dir]
  eristack-schema describe <definition.ts>
  eristack-schema parity --sqlite [--cwd dir] [--config file]
  eristack-schema parity --url <postgres-url> [--cwd dir] [--config file]
  eristack-schema --help
  eristack-schema --version
`);
}

function parseCommonFlags(args: string[]): {
  rest: string[];
  cwd: string;
  config?: string;
  workspace: boolean;
  root?: string;
  url?: string;
  sqlite: boolean;
} {
  let cwd = process.cwd();
  let config: string | undefined;
  let workspace = false;
  let root: string | undefined;
  let url: string | undefined;
  let sqlite = false;
  const rest: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (arg === "--cwd") {
      const next = args[++i];
      if (!next) throw new Error("--cwd requires a directory");
      cwd = path.resolve(next);
      continue;
    }
    if (arg === "--config") {
      const next = args[++i];
      if (!next) throw new Error("--config requires a file path");
      config = next;
      continue;
    }
    if (arg === "--workspace") {
      workspace = true;
      continue;
    }
    if (arg === "--root") {
      const next = args[++i];
      if (!next) throw new Error("--root requires a directory");
      root = path.resolve(next);
      continue;
    }
    if (arg === "--url") {
      const next = args[++i];
      if (!next) throw new Error("--url requires a postgres connection string");
      url = next;
      continue;
    }
    if (arg === "--sqlite") {
      sqlite = true;
      continue;
    }
    if (arg === "--help" || arg === "-h") {
      usage();
      process.exit(0);
    }
    if (arg === "--version" || arg === "-v") {
      process.stdout.write(`${pkgVersion}\n`);
      process.exit(0);
    }
    if (arg.startsWith("-")) {
      throw new Error(`Unknown flag: ${arg}`);
    }
    rest.push(arg);
  }
  return { rest, cwd, config, workspace, root, url, sqlite };
}

async function cmdGenerate(cwd: string, config?: string): Promise<number> {
  const report = await runGenerate({ cwd, configPath: config });
  for (const p of report.written) {
    process.stdout.write(`wrote ${p}\n`);
  }
  if (report.written.length === 0) {
    process.stdout.write("generate: all outputs up to date\n");
  }
  return 0;
}

async function cmdCheck(
  cwd: string,
  config: string | undefined,
  workspace: boolean,
  root?: string,
): Promise<number> {
  if (workspace) {
    const rootDir = root ?? path.resolve(fileURLToPath(import.meta.url), "../../../../..");
    const configs = discoverSchemaConfigPaths(rootDir);
    if (configs.length === 0) {
      process.stderr.write(`check --workspace: no eristack-schema.config.* under ${rootDir}/packages\n`);
      return 1;
    }
    let failed = false;
    for (const configPath of configs) {
      const dir = path.dirname(configPath);
      const report = await runCheck({ cwd: dir, configPath });
      if (report.ok) continue;
      failed = true;
      process.stderr.write(`drift: ${report.configPath}\n`);
      for (const m of report.mismatches) {
        process.stderr.write(`  ${m.reason}: ${m.path}\n`);
      }
    }
    if (failed) {
      process.stderr.write("Fix: eristack-schema generate (per package) or eristack-schema check --workspace after generate\n");
      return 1;
    }
    process.stdout.write(`check --workspace: ${configs.length} config(s) OK\n`);
    return 0;
  }
  const report = await runCheck({ cwd, configPath: config });
  if (report.ok) {
    process.stdout.write("check: OK\n");
    return 0;
  }
  process.stderr.write("Generated outputs are out of date or missing:\n");
  for (const m of report.mismatches) {
    process.stderr.write(`  ${m.reason}: ${m.path}\n`);
  }
  process.stderr.write("Fix: eristack-schema generate\n");
  return 1;
}

async function cmdDescribe(definitionPath: string): Promise<number> {
  const ir = await loadDefinitionIr(path.resolve(definitionPath));
  for (const table of Object.values(ir.tables)) {
    process.stdout.write(`${describeTable(table)}\n\n`);
  }
  return 0;
}

function locateTsxCli(from: string): string {
  const candidates = [
    path.join(from, "node_modules", ".bin", "tsx"),
    path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "node_modules", ".bin", "tsx"),
    path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "node_modules", ".bin", "tsx"),
  ];
  for (const c of candidates) {
    if (existsSync(c)) return c;
  }
  throw new Error("tsx CLI not found — add tsx as a devDependency for eristack-schema parity --sqlite");
}

async function cmdParitySqlite(cwd: string, config: string | undefined): Promise<number> {
  const packageRoot = path.resolve(cwd);
  const worker = path.join(path.dirname(fileURLToPath(import.meta.url)), "parity-sqlite-cli.js");
  const tsx = locateTsxCli(packageRoot);
  const args = [worker, packageRoot];
  if (config) args.push(config);
  const result = spawnSync(tsx, args, { stdio: "inherit", cwd: packageRoot, env: { ...process.env, TZ: "UTC" } });
  return result.status ?? 1;
}

async function cmdParity(cwd: string, config: string | undefined, url: string): Promise<number> {
  const packageRoot = path.resolve(cwd);
  const loaded = await loadSchemaConfig({ cwd, configPath: config });
  let failed = false;
  const sets = resolveRelations(
    await Promise.all(loaded.outputs.map((o) => loadDefinitionIr(o.definition))),
  );
  for (const [i, output] of loaded.outputs.entries()) {
    const ir = sets[i]!;
    const report = await comparePostgresSchemas({
      url,
      tables: ir,
      siblings: paritySiblings(
        sets,
        loaded.outputs.map((o) => o.prisma?.modelNames),
        i,
      ),
      modelNames: output.prisma?.modelNames,
      packageRoot,
      knownDifferences: loaded.knownDifferences,
      idColumn: output.drizzle?.idColumn
        ? {
            ...output.drizzle.idColumn,
            module: resolveConfigModulePath(loaded.configDir, output.drizzle.idColumn.module),
          }
        : undefined,
    });
    for (const note of report.notes) {
      process.stdout.write(`parity note: ${note}\n`);
    }
    if (report.ok) continue;
    failed = true;
    process.stderr.write(`parity differences for ${output.definition}:\n`);
    for (const d of report.differences) {
      process.stderr.write(`  ${d}\n`);
    }
  }
  return failed ? 1 : 0;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (args.length === 0) {
    usage();
    process.exit(1);
  }
  if (args[0] === "--help" || args[0] === "-h") {
    usage();
    process.exit(0);
  }
  if (args[0] === "--version" || args[0] === "-v") {
    process.stdout.write(`${pkgVersion}\n`);
    process.exit(0);
  }

  const cmd = args[0];
  const flags = parseCommonFlags(args.slice(1));

  try {
    let code = 0;
    if (cmd === "generate") {
      if (flags.rest.length > 0) throw new Error("Unexpected arguments to generate");
      code = await cmdGenerate(flags.cwd, flags.config);
    } else if (cmd === "check") {
      if (flags.rest.length > 0 && !flags.workspace) {
        throw new Error("Unexpected arguments to check");
      }
      code = await cmdCheck(flags.cwd, flags.config, flags.workspace, flags.root);
    } else if (cmd === "describe") {
      const target = flags.rest[0];
      if (!target) throw new Error("describe requires a definition file path");
      code = await cmdDescribe(target);
    } else if (cmd === "parity") {
      if (flags.sqlite && flags.url) {
        throw new Error("parity: use either --sqlite or --url, not both");
      }
      if (flags.sqlite) {
        code = await cmdParitySqlite(flags.cwd, flags.config);
      } else if (flags.url) {
        code = await cmdParity(flags.cwd, flags.config, flags.url);
      } else {
        throw new Error("parity requires --sqlite or --url <postgres-url>");
      }
    } else {
      throw new Error(`Unknown command: ${cmd}`);
    }
    process.exit(code);
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  }
}

main();