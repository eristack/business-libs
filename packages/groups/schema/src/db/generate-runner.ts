import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import type { SchemaConfig, SchemaOutputEntry } from "./config.js";
import { loadSchemaConfig } from "./config-load.js";
import type { PrismaProvider } from "./dialect.js";
import { loadDefinitionIr } from "./definition-load.js";
import { generateDrizzleModule } from "./drizzle/index.js";
import type { DrizzleDialectId } from "./drizzle/types.js";
import {
  DEFAULT_HEADER,
  DEFAULT_ID_COLUMN,
  DEFAULT_MONEY_AMOUNT_COLUMN,
} from "./drizzle/types.js";
import { generatePrismaFragment } from "./prisma/index.js";
import { DEFAULT_PRISMA_HEADER } from "./prisma/types.js";

export interface GeneratedFile {
  readonly path: string;
  readonly content: string;
}

export interface GenerateReport {
  readonly configPath: string;
  readonly written: readonly string[];
  readonly unchanged: readonly string[];
}

export interface CheckMismatch {
  readonly path: string;
  readonly reason: "missing" | "differs";
}

export interface CheckReport {
  readonly configPath: string;
  readonly ok: boolean;
  readonly mismatches: readonly CheckMismatch[];
}

const DEFAULT_DIALECTS: readonly DrizzleDialectId[] = ["pgsql", "mysql", "sqlite"];
const DEFAULT_PROVIDERS: readonly PrismaProvider[] = ["postgresql", "sqlite"];

function normalizeNewlines(content: string): string {
  const lf = content.replace(/\r\n/g, "\n");
  if (!lf.endsWith("\n")) return `${lf}\n`;
  return lf;
}

function resolveModulePath(configDir: string, modulePath: string): string {
  if (modulePath.startsWith("@") || modulePath.startsWith("node:")) return modulePath;
  if (path.isAbsolute(modulePath)) return modulePath;
  return path.resolve(configDir, modulePath);
}

function resolveIdColumn(
  drizzle: SchemaOutputEntry["drizzle"],
  configDir: string,
): { module: string; name: string } {
  const base = drizzle?.idColumn ?? DEFAULT_ID_COLUMN;
  return { ...base, module: resolveModulePath(configDir, base.module) };
}

export async function plannedFiles(
  config: SchemaConfig,
): Promise<readonly GeneratedFile[]> {
  const files: GeneratedFile[] = [];
  for (const output of config.outputs) {
    const ir = await loadDefinitionIr(output.definition);
    const idColumn = resolveIdColumn(output.drizzle, config.configDir);
    if (output.drizzle) {
      const dialects = output.drizzle.dialects ?? DEFAULT_DIALECTS;
      let relId = path.relative(path.dirname(output.drizzle.out), idColumn.module);
      if (!relId.startsWith(".")) relId = `./${relId}`;
      const moneyCol = output.drizzle.moneyAmountColumn ?? DEFAULT_MONEY_AMOUNT_COLUMN;
      const moneyResolved = resolveModulePath(config.configDir, moneyCol.module);
      let relMoney = path.relative(path.dirname(output.drizzle.out), moneyResolved);
      if (!relMoney.startsWith(".")) relMoney = `./${relMoney}`;
      const content = generateDrizzleModule(ir, {
        dialects,
        header: output.drizzle.header ?? DEFAULT_HEADER,
        idColumn: { ...idColumn, module: relId },
        moneyAmountColumn: {
          name: moneyCol.name,
          module: relMoney.startsWith(".") ? relMoney : `./${relMoney}`,
        },
      });
      files.push({ path: output.drizzle.out, content: normalizeNewlines(content) });
    }

    if (output.prisma) {
      const providers = output.prisma.providers ?? DEFAULT_PROVIDERS;
      for (const provider of providers) {
        const outPath = output.prisma.out.replace("{provider}", provider);
        const fragment = generatePrismaFragment(ir, {
          provider,
          modelNames: output.prisma.modelNames,
          header: output.prisma.header ?? DEFAULT_PRISMA_HEADER,
        });
        files.push({ path: outPath, content: normalizeNewlines(fragment) });
      }
    }
  }
  return files;
}

function writePlanned(files: readonly GeneratedFile[]): { written: string[]; unchanged: string[] } {
  const written: string[] = [];
  const unchanged: string[] = [];
  for (const file of files) {
    mkdirSync(path.dirname(file.path), { recursive: true });
    if (existsSync(file.path)) {
      const existing = readFileSync(file.path, "utf8");
      if (existing === file.content) {
        unchanged.push(file.path);
        continue;
      }
    }
    writeFileSync(file.path, file.content, "utf8");
    written.push(file.path);
  }
  return { written, unchanged };
}

export async function runGenerate(options: {
  readonly cwd?: string;
  readonly configPath?: string;
}): Promise<GenerateReport> {
  const config = await loadSchemaConfig(options);
  const files = await plannedFiles(config);
  const { written, unchanged } = writePlanned(files);
  return { configPath: config.configPath, written, unchanged };
}

export async function runCheck(options: {
  readonly cwd?: string;
  readonly configPath?: string;
}): Promise<CheckReport> {
  const config = await loadSchemaConfig(options);
  const files = await plannedFiles(config);
  const mismatches: CheckMismatch[] = [];
  for (const file of files) {
    if (!existsSync(file.path)) {
      mismatches.push({ path: file.path, reason: "missing" });
      continue;
    }
    const existing = readFileSync(file.path, "utf8");
    if (existing !== file.content) {
      mismatches.push({ path: file.path, reason: "differs" });
    }
  }
  return {
    configPath: config.configPath,
    ok: mismatches.length === 0,
    mismatches,
  };
}