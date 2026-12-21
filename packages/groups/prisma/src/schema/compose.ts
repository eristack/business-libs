import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { resolvePrismaSchemaProvider, type PrismaFragmentProvider } from "./provider.js";
import { resolveFragment } from "./resolve-fragment.js";

const MANAGED_BEGIN = (source: string) =>
  `// --- begin @eristack/prisma managed (${source}) ---`;
const MANAGED_END = (source: string) =>
  `// --- end @eristack/prisma managed (${source}) ---`;

export type ComposePrismaSchemaOptions = {
  outDir: string;
  /** Absolute paths or package specifiers (see resolveFragment). */
  fragments: string[];
  /** Prisma datasource provider for `.../schema.prisma` resolution. */
  provider?: PrismaFragmentProvider;
  /** Remove prior managed copies in outDir before writing. */
  clean?: boolean;
  fromDir?: string;
  dialectEnv?: string;
  databaseUrlEnv?: string;
};

export type PrismaSchemaCollision = {
  kind: "model" | "table";
  name: string;
  sources: string[];
};

export type ComposePrismaSchemaReport = {
  outDir: string;
  copied: { source: string; dest: string }[];
  collisions: PrismaSchemaCollision[];
};

type ParsedModel = {
  modelName: string;
  tableName: string;
  file: string;
};

const MODEL_RE = /^\s*model\s+(\w+)\s*\{/gm;
const MAP_RE = /@@map\("([^"]+)"\)/;

function stripManagedBlocks(content: string): string {
  const lines = content.split("\n");
  const out: string[] = [];
  let skipping = false;
  for (const line of lines) {
    if (line.includes("begin @eristack/prisma managed")) {
      skipping = true;
      continue;
    }
    if (line.includes("end @eristack/prisma managed")) {
      skipping = false;
      continue;
    }
    if (!skipping) {
      out.push(line);
    }
  }
  return out.join("\n");
}

function parseModels(filePath: string, content: string): ParsedModel[] {
  const models: ParsedModel[] = [];
  let match: RegExpExecArray | null;
  MODEL_RE.lastIndex = 0;
  while ((match = MODEL_RE.exec(content))) {
    const modelName = match[1]!;
    const blockStart = match.index;
    const block = content.slice(blockStart, blockStart + 800);
    const mapMatch = block.match(MAP_RE);
    const tableName = mapMatch?.[1] ?? modelName;
    models.push({ modelName, tableName, file: filePath });
  }
  return models;
}

function scanExistingModels(outDir: string): ParsedModel[] {
  if (!existsSync(outDir)) {
    return [];
  }
  const files = readdirSync(outDir).filter((f) => f.endsWith(".prisma"));
  const models: ParsedModel[] = [];
  for (const file of files) {
    const full = path.join(outDir, file);
    const content = stripManagedBlocks(readFileSync(full, "utf8"));
    models.push(...parseModels(full, content));
  }
  return models;
}

function findCollisions(models: ParsedModel[]): PrismaSchemaCollision[] {
  const byModel = new Map<string, string[]>();
  const byTable = new Map<string, string[]>();

  for (const m of models) {
    const modelSources = byModel.get(m.modelName) ?? [];
    modelSources.push(m.file);
    byModel.set(m.modelName, modelSources);

    const tableSources = byTable.get(m.tableName) ?? [];
    tableSources.push(m.file);
    byTable.set(m.tableName, tableSources);
  }

  const collisions: PrismaSchemaCollision[] = [];
  for (const [name, sources] of byModel) {
    if (sources.length > 1) {
      collisions.push({ kind: "model", name, sources: [...new Set(sources)] });
    }
  }
  for (const [name, sources] of byTable) {
    if (sources.length > 1) {
      collisions.push({ kind: "table", name, sources: [...new Set(sources)] });
    }
  }
  return collisions;
}

function managedDestName(sourceSpecifier: string, absolutePath: string): string {
  const base = path.basename(absolutePath, ".prisma");
  const safePkg = sourceSpecifier.replace(/[@/]/g, "_").replace(/_+/g, "_");
  return `eristack__${safePkg}__${base}.prisma`;
}

/**
 * Copy published Eristack Prisma fragments into the app's schema folder.
 * Detects duplicate model names and @@map table names across fragments and app files.
 */
export function composePrismaSchema(options: ComposePrismaSchemaOptions): ComposePrismaSchemaReport {
  const outDir = path.resolve(options.outDir);
  const provider = resolvePrismaSchemaProvider({
    provider: options.provider,
    dialectEnv: options.dialectEnv,
    databaseUrlEnv: options.databaseUrlEnv,
  });
  mkdirSync(outDir, { recursive: true });

  if (options.clean) {
    for (const file of readdirSync(outDir)) {
      if (file.startsWith("eristack__") && file.endsWith(".prisma")) {
        rmSync(path.join(outDir, file), { force: true });
      }
    }
  }

  const copied: ComposePrismaSchemaReport["copied"] = [];
  const allModels: ParsedModel[] = scanExistingModels(outDir);

  for (const specifier of options.fragments) {
    const absolute = resolveFragment(specifier, {
      fromDir: options.fromDir,
      provider,
    });
    const raw = readFileSync(absolute, "utf8");
    const body = raw.trim();
    const destName = managedDestName(specifier, absolute);
    const dest = path.join(outDir, destName);

    const wrapped = [
      MANAGED_BEGIN(specifier),
      body,
      MANAGED_END(specifier),
      "",
    ].join("\n");

    writeFileSync(dest, wrapped, "utf8");
    copied.push({ source: specifier, dest });

    const parsed = parseModels(dest, body);
    allModels.push(...parsed);
  }

  return {
    outDir,
    copied,
    collisions: findCollisions(allModels),
  };
}

/** Write generator + datasource stubs for tests or app scaffolding. */
export function writePrismaBaseSchema(
  schemaDir: string,
  options: {
    provider: "sqlite" | "postgresql";
    clientOutput?: string;
  },
): void {
  mkdirSync(schemaDir, { recursive: true });
  const output = options.clientOutput ?? "../generated";
  const base = path.join(schemaDir, "base.prisma");
  writeFileSync(
    base,
    `generator client {
  provider = "prisma-client"
  output   = "${output}"
}

datasource db {
  provider = "${options.provider}"
}
`,
    "utf8",
  );
}

export function copyFragmentFile(sourceAbsolute: string, dest: string) {
  copyFileSync(sourceAbsolute, dest);
}