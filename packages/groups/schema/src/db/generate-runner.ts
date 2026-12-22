import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import type { SchemaConfig, SchemaOutputEntry } from "./config.js";
import { loadSchemaConfig } from "./config-load.js";
import type { PrismaProvider } from "./dialect.js";
import { loadDefinitionIr } from "./definition-load.js";
import { generateDrizzleModule } from "./drizzle/index.js";
import type { DrizzleDialectId } from "./drizzle/types.js";
import { DEFAULT_HEADER } from "./drizzle/types.js";
import type { IdColumnImport } from "./drizzle/types.js";
import {
  drizzleEmitImportModule,
  resolveConfigModulePath,
} from "./import-specifier.js";
import { buildPrismaRelationContext, generatePrismaFragment } from "./prisma/index.js";
import { resolveRelations } from "./relations.js";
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

function resolveIdColumn(
  drizzle: SchemaOutputEntry["drizzle"],
  configDir: string,
): IdColumnImport | undefined {
  if (!drizzle?.idColumn) return undefined;
  return {
    ...drizzle.idColumn,
    module: resolveConfigModulePath(configDir, drizzle.idColumn.module),
  };
}

export async function plannedFiles(
  config: SchemaConfig,
): Promise<readonly GeneratedFile[]> {
  const files: GeneratedFile[] = [];
  // Resolve foreign keys across every output of this config before emitting anything.
  const loaded = await Promise.all(config.outputs.map((o) => loadDefinitionIr(o.definition)));
  const sets = resolveRelations(loaded);
  const relations = buildPrismaRelationContext(
    sets.map((set, i) => ({ set, modelNames: config.outputs[i]!.prisma?.modelNames })),
  );
  for (const [i, output] of config.outputs.entries()) {
    const ir = sets[i]!;
    const idColumn = resolveIdColumn(output.drizzle, config.configDir);
    if (output.drizzle) {
      const dialects = output.drizzle.dialects ?? DEFAULT_DIALECTS;
      const content = generateDrizzleModule(ir, {
        dialects,
        header: output.drizzle.header ?? DEFAULT_HEADER,
        ...(idColumn
          ? {
              idColumn: {
                ...idColumn,
                module: drizzleEmitImportModule(output.drizzle.out, idColumn.module),
              },
            }
          : {}),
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
          relations,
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