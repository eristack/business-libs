import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import Database from "better-sqlite3";
import { canUseBetterSqlite } from "./sqlite.js";

const REPO_ROOT = path.resolve(fileURLToPath(import.meta.url), "../../../..");
// Inside the harness node_modules so generated clients resolve @prisma/client by normal Node lookup (gitignored).
const GENERATED_ROOT = path.join(REPO_ROOT, "tooling/test-harness/node_modules/.cache/eristack-prisma");
mkdirSync(GENERATED_ROOT, { recursive: true });

export type PrismaSqliteTestClient = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  prisma: any;
  dir: string;
  dbFile: string;
  cleanup: () => void;
};

type CacheEntry = {
  dir: string;
  clientImportPath: string;
};

const clientCache = new Map<string, CacheEntry>();

function locatePrismaCli(): string {
  const candidates = [
    path.join(REPO_ROOT, "node_modules", ".bin", "prisma"),
    path.join(REPO_ROOT, "packages/groups/prisma/node_modules/.bin/prisma"),
    path.join(REPO_ROOT, "tooling/test-harness/node_modules/.bin/prisma"),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }
  throw new Error("prisma CLI not found — install prisma in the workspace");
}

function runPrisma(args: string[], cwd: string) {
  const prisma = locatePrismaCli();
  const result = spawnSync(prisma, args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (result.status !== 0) {
    throw new Error(
      `prisma ${args.join(" ")} failed (${result.status}): ${result.stderr || result.stdout}`,
    );
  }
  return result.stdout;
}

function hashFragments(fragments: string[]): string {
  return createHash("sha256").update(fragments.join("\0")).digest("hex").slice(0, 16);
}

function writeBaseSchema(schemaDir: string) {
  writeFileSync(
    path.join(schemaDir, "base.prisma"),
    `generator client {
  provider = "prisma-client"
  output   = "../generated"
}

datasource db {
  provider = "sqlite"
}
`,
    "utf8",
  );
}

function writePrismaConfig(dir: string, dbFile: string) {
  writeFileSync(
    path.join(dir, "prisma.config.ts"),
    `import { defineConfig } from "prisma/config";
export default defineConfig({
  schema: "prisma/schema",
  datasource: { url: "file:${dbFile.replace(/\\/g, "/")}" },
});
`,
    "utf8",
  );
}

function ensureGenerated(fragments: string[]): CacheEntry {
  const key = hashFragments(fragments);
  const existing = clientCache.get(key);
  if (existing && existsSync(existing.clientImportPath)) {
    return existing;
  }

  const dir = path.join(GENERATED_ROOT, key);
  const schemaDir = path.join(dir, "prisma", "schema");
  mkdirSync(schemaDir, { recursive: true });
  writeBaseSchema(schemaDir);

  for (const fragment of fragments) {
    writeFileSync(
      path.join(schemaDir, path.basename(fragment)),
      readFileSync(fragment, "utf8"),
      "utf8",
    );
  }

  writePrismaConfig(dir, path.join(dir, "placeholder.sqlite"));

  runPrisma(["generate", "--config", "prisma.config.ts"], dir);

  const entry = {
    dir,
    clientImportPath: path.join(dir, "prisma", "generated", "client.ts"),
  };
  clientCache.set(key, entry);
  return entry;
}

/** True when better-sqlite3 works and the workspace prisma CLI is available. */
export function canUsePrisma(): boolean {
  if (!canUseBetterSqlite()) {
    return false;
  }
  try {
    locatePrismaCli();
    return true;
  } catch {
    return false;
  }
}

export type CreatePrismaSqliteTestClientOptions = {
  /** Absolute paths to fragment `.prisma` files (models only). */
  fragments: string[];
  /** Reuse an existing sqlite file; skip DDL when schema already applied. */
  sqlitePath?: string;
  applySchema?: boolean;
};

/**
 * Compose schema, generate client, apply DDL to a temp sqlite db (unless sqlitePath + applySchema:false).
 */
export async function createPrismaSqliteTestClient(
  options: CreatePrismaSqliteTestClientOptions,
): Promise<PrismaSqliteTestClient> {
  const generated = ensureGenerated(options.fragments);

  const workDir = mkdtempSync(path.join(tmpdir(), "eristack-prisma-run-"));
  const dbFile =
    options.sqlitePath?.replace(/^file:/, "") ?? path.join(workDir, "test.sqlite");

  writePrismaConfig(workDir, dbFile);

  const applySchema = options.applySchema ?? true;
  if (applySchema) {
    const schemaDir = path.join(generated.dir, "prisma", "schema");
    const ddl = runPrisma(
      [
        "migrate",
        "diff",
        "--from-empty",
        "--to-schema",
        schemaDir,
        "--script",
        "--config",
        path.join(workDir, "prisma.config.ts"),
      ],
      workDir,
    );
    const sqlite = new Database(dbFile);
    sqlite.exec(ddl);
    sqlite.close();
  }

  const { PrismaBetterSqlite3 } = await import("@prisma/adapter-better-sqlite3");
  const clientUrl = `file:${dbFile}`;
  const mod = await import(pathToFileURL(generated.clientImportPath).href);
  const PrismaClient = mod.PrismaClient;
  const prisma = new PrismaClient({
    adapter: new PrismaBetterSqlite3({ url: clientUrl }),
  });

  return {
    prisma,
    dir: workDir,
    dbFile,
    cleanup: () => {
      void prisma.$disconnect();
      rmSync(workDir, { recursive: true, force: true });
    },
  };
}