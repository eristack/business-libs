import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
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

/** Each process generates into its own directory: parallel test files must never share one. */
const PROCESS_TAG = `${process.pid}-${Math.random().toString(36).slice(2, 8)}`;

/** Best-effort removal of generated clients left by earlier runs (older than a day). */
function pruneStaleGenerated() {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  try {
    for (const name of readdirSync(GENERATED_ROOT)) {
      const full = path.join(GENERATED_ROOT, name);
      if (statSync(full).mtimeMs < cutoff) rmSync(full, { recursive: true, force: true });
    }
  } catch {
    /* another process may be pruning too */
  }
}
pruneStaleGenerated();

export type PrismaTestProvider = "sqlite" | "postgresql";

export type PrismaSqliteTestClient = {
  /** Postgres mode only: the throwaway schema holding this client's tables. */
  pgSchema?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  prisma: any;
  /** Active Prisma datasource provider for the client (`postgresql` when `ERISTACK_PRISMA_TEST_PG_URL` is set). */
  provider: PrismaTestProvider;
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

function writeBaseSchema(schemaDir: string, provider: "sqlite" | "postgresql" = "sqlite") {
  writeFileSync(
    path.join(schemaDir, "base.prisma"),
    `generator client {
  provider = "prisma-client"
  output   = "../generated"
}

datasource db {
  provider = "${provider}"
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

function ensureGenerated(
  fragments: string[],
  provider: "sqlite" | "postgresql" = "sqlite",
): CacheEntry {
  const key = hashFragments([provider, ...fragments]);
  const existing = clientCache.get(key);
  if (existing && existsSync(existing.clientImportPath)) {
    return existing;
  }

  const dir = path.join(GENERATED_ROOT, `${key}-${PROCESS_TAG}`);
  const schemaDir = path.join(dir, "prisma", "schema");
  mkdirSync(schemaDir, { recursive: true });
  writeBaseSchema(schemaDir, provider);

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
  /** Stay on SQLite even when `ERISTACK_PRISMA_TEST_PG_URL` is set (tests that read the raw file). */
  sqliteOnly?: boolean;
};

/**
 * Compose schema, generate client, apply DDL to a temp sqlite db (unless sqlitePath + applySchema:false).
 */
export async function createPrismaSqliteTestClient(
  options: CreatePrismaSqliteTestClientOptions,
): Promise<PrismaSqliteTestClient> {
  const pgUrl = process.env.ERISTACK_PRISMA_TEST_PG_URL;
  if (pgUrl && !options.sqlitePath && !options.sqliteOnly) {
    // Generated fragments ship one file per provider: swap in the Postgres variant.
    const pgFragments = options.fragments.map((f) =>
      f.replace(/\.sqlite\.prisma$/, ".postgresql.prisma"),
    );
    return createPrismaPostgresTestClient(pgFragments, pgUrl);
  }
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
    adapter: new PrismaBetterSqlite3({ url: clientUrl }, { timestampFormat: "unixepoch-ms" }),
  });

  return {
    prisma,
    provider: "sqlite",
    dir: workDir,
    dbFile,
    cleanup: () => {
      void prisma.$disconnect();
      rmSync(workDir, { recursive: true, force: true });
    },
  };
}

/**
 * Postgres variant, used automatically by `createPrismaSqliteTestClient` when
 * `ERISTACK_PRISMA_TEST_PG_URL` is set (e.g. postgres://localhost:5432/scratch) and the
 * caller does not need a sqlite file. Each client gets its own schema, dropped on cleanup.
 */
async function createPrismaPostgresTestClient(
  fragments: string[],
  baseUrl: string,
): Promise<PrismaSqliteTestClient> {
  const generated = ensureGenerated(fragments, "postgresql");
  const workDir = mkdtempSync(path.join(tmpdir(), "eristack-prisma-pg-"));
  const schemaName = `t_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
  const url = new URL(baseUrl);
  url.searchParams.set("schema", schemaName);
  const urlString = url.toString();

  writeFileSync(
    path.join(workDir, "prisma.config.ts"),
    `import { defineConfig } from "prisma/config";
export default defineConfig({
  schema: "prisma/schema",
  datasource: { url: ${JSON.stringify(urlString)} },
});
`,
    "utf8",
  );
  const schemaDir = path.join(generated.dir, "prisma", "schema");
  const ddl = runPrisma(
    ["migrate", "diff", "--from-empty", "--to-schema", schemaDir, "--script", "--config", path.join(workDir, "prisma.config.ts")],
    workDir,
  );

  const pg = await import("pg");
  const admin = new pg.default.Client({ connectionString: baseUrl });
  await admin.connect();
  await admin.query(`CREATE SCHEMA "${schemaName}"`);
  await admin.query(`SET search_path TO "${schemaName}"; ${ddl}`);
  await admin.end();

  const { PrismaPg } = await import("@prisma/adapter-pg");
  const mod = await import(pathToFileURL(generated.clientImportPath).href);
  const prisma = new mod.PrismaClient({
    adapter: new PrismaPg({ connectionString: baseUrl, options: "-c timezone=UTC" }, { schema: schemaName }),
  });

  return {
    prisma,
    provider: "postgresql",
    pgSchema: schemaName,
    dir: workDir,
    dbFile: "",
    cleanup: () => {
      void (async () => {
        await prisma.$disconnect();
        const c = new pg.default.Client({ connectionString: baseUrl });
        await c.connect();
        await c.query(`DROP SCHEMA IF EXISTS "${schemaName}" CASCADE`);
        await c.end();
        rmSync(workDir, { recursive: true, force: true });
      })();
    },
  };
}
