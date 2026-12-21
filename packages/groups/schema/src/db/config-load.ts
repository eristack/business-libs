import { existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import type { SchemaConfig, SchemaConfigInput } from "./config.js";
import { defineSchemaConfig } from "./config.js";

const CONFIG_BASENAMES = [
  "eristack-schema.config.ts",
  "eristack-schema.config.mjs",
  "eristack-schema.config.js",
] as const;

export function resolveConfigPath(cwd: string, explicit?: string): string {
  if (explicit) {
    const resolved = path.resolve(cwd, explicit);
    if (!existsSync(resolved)) {
      throw new Error(`Config not found: ${resolved}`);
    }
    return resolved;
  }
  for (const name of CONFIG_BASENAMES) {
    const candidate = path.join(cwd, name);
    if (existsSync(candidate)) return candidate;
  }
  throw new Error(
    `No eristack-schema.config.{ts,mjs,js} in ${cwd} — pass --config or add a config file`,
  );
}

async function importConfigModule(configPath: string): Promise<SchemaConfigInput> {
  const ext = path.extname(configPath);
  if (ext === ".ts") {
    let tsImport: (url: string, parent?: string) => Promise<Record<string, unknown>>;
    try {
      const tsx = await import("tsx/esm/api");
      tsImport = tsx.tsImport as (url: string, parent?: string) => Promise<Record<string, unknown>>;
    } catch {
      throw new Error(
        `Cannot load TypeScript config ${configPath}: install \`tsx\` (e.g. pnpm add -D tsx) or use eristack-schema.config.mjs`,
      );
    }
    const mod = await tsImport(pathToFileURL(configPath).href, import.meta.url);
    const value = mod.default ?? mod;
    if (!value || typeof value !== "object" || !("outputs" in value)) {
      throw new Error(`${configPath}: default export must be defineSchemaConfig({ outputs: [...] })`);
    }
    return value as SchemaConfigInput;
  }
  const mod = await import(pathToFileURL(configPath).href);
  const value = mod.default ?? mod;
  if (!value || typeof value !== "object" || !("outputs" in value)) {
    throw new Error(`${configPath}: default export must be defineSchemaConfig({ outputs: [...] })`);
  }
  return value as SchemaConfigInput;
}

function resolveOutputPaths(configDir: string, input: SchemaConfigInput): SchemaConfig {
  const outputs = input.outputs.map((entry) => ({
    ...entry,
    definition: path.resolve(configDir, entry.definition),
    drizzle: entry.drizzle
      ? { ...entry.drizzle, out: path.resolve(configDir, entry.drizzle.out) }
      : undefined,
    prisma: entry.prisma
      ? { ...entry.prisma, out: path.resolve(configDir, entry.prisma.out) }
      : undefined,
  }));
  return {
    outputs,
    ...(input.knownDifferences !== undefined
      ? { knownDifferences: input.knownDifferences }
      : {}),
    configDir,
    configPath: "",
  };
}

export async function loadSchemaConfig(options: {
  readonly cwd?: string;
  readonly configPath?: string;
}): Promise<SchemaConfig> {
  const cwd = path.resolve(options.cwd ?? process.cwd());
  const configPath = resolveConfigPath(cwd, options.configPath);
  const raw = await importConfigModule(configPath);
  const resolved = resolveOutputPaths(path.dirname(configPath), raw);
  return { ...resolved, configPath };
}

export { CONFIG_BASENAMES, defineSchemaConfig };