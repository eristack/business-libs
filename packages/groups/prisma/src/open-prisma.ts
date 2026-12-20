import { mkdirSync } from "node:fs";
import path from "node:path";
import { resolveAppDbDialect, type AppDbDialect } from "./dialect.js";
import { redactDatabaseLocation } from "./redact.js";
import type { PrismaClientConstructor, PrismaClientLike } from "./types.js";

export type OpenPrismaEnv = {
  dialectEnv?: string;
  databaseUrlEnv?: string;
};

export type OpenPrismaOptions<T extends PrismaClientLike = PrismaClientLike> = {
  PrismaClient: PrismaClientConstructor<T>;
  dialect?: AppDbDialect;
  /** sqlite file URL/path or postgres connection string when not using env. */
  url?: string;
  /** Pre-built driver adapter — skips lazy adapter construction. */
  adapter?: unknown;
  env?: OpenPrismaEnv;
};

export type OpenPrismaResult<T extends PrismaClientLike = PrismaClientLike> = {
  prisma: T;
  dialect: AppDbDialect;
  /** File path or redacted Postgres URL — safe for health checks. */
  location: string;
  close: () => Promise<void>;
};

function defaultSqlitePath(): string {
  const fromEnv = process.env.SQLITE_PATH?.trim();
  if (fromEnv) {
    return fromEnv;
  }
  return path.join(process.cwd(), "data", "app.sqlite");
}

function sqliteFileUrl(file: string): string {
  const trimmed = file.trim();
  if (trimmed.startsWith("file:")) {
    return trimmed;
  }
  return `file:${trimmed}`;
}

async function buildAdapter(dialect: AppDbDialect, url: string): Promise<unknown> {
  if (dialect === "pgsql") {
    const { PrismaPg } = await import("@prisma/adapter-pg");
    return new PrismaPg({ connectionString: url });
  }
  const { PrismaBetterSqlite3 } = await import("@prisma/adapter-better-sqlite3");
  const fileUrl = sqliteFileUrl(url);
  return new PrismaBetterSqlite3({ url: fileUrl });
}

/**
 * Open one Prisma client for the app. Eristack adapter packages never call this —
 * the app generates a client, runs migrations, and injects `prisma` into services.
 */
export async function openPrisma<T extends PrismaClientLike = PrismaClientLike>(
  options: OpenPrismaOptions<T>,
): Promise<OpenPrismaResult<T>> {
  const env = options.env ?? {};
  const dialect =
    options.dialect ??
    resolveAppDbDialect({
      dialectEnv: env.dialectEnv ?? process.env.APP_DB_DIALECT,
      databaseUrlEnv: env.databaseUrlEnv ?? options.url ?? process.env.DATABASE_URL,
    });

  let location: string;
  let adapter = options.adapter;

  if (dialect === "pgsql") {
    const url = (options.url ?? env.databaseUrlEnv ?? process.env.DATABASE_URL ?? "").trim();
    if (!url) {
      throw new Error("openPrisma(pgsql): DATABASE_URL is required");
    }
    location = redactDatabaseLocation(url);
    if (!adapter) {
      adapter = await buildAdapter("pgsql", url);
    }
  } else {
    const raw = options.url?.trim() || defaultSqlitePath();
    const file = raw.replace(/^file:/, "");
    mkdirSync(path.dirname(file), { recursive: true });
    location = file;
    if (!adapter) {
      adapter = await buildAdapter("sqlite", raw.startsWith("file:") ? raw : sqliteFileUrl(file));
    }
  }

  const prisma = new options.PrismaClient({ adapter });

  return {
    prisma,
    dialect,
    location,
    close: async () => {
      await prisma.$disconnect();
    },
  };
}