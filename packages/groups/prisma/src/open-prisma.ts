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
  /**
   * Postgres pool config merged into the default adapter (ignored when `adapter` is set).
   * `options` is appended with `-c timezone=UTC` unless `pgSessionTimezoneUtc` is false.
   */
  pgPoolConfig?: Record<string, unknown>;
  /** Default true — session timezone UTC avoids adapter-pg timestamptz offset bugs. */
  pgSessionTimezoneUtc?: boolean;
  /** Optional Postgres schema / search_path (second argument to `@prisma/adapter-pg`). */
  pgSchema?: string;
  /**
   * SQLite `@prisma/adapter-better-sqlite3` timestamp encoding (second ctor argument).
   * Default `unixepoch-ms` so `DateTime` fields match Drizzle `integer` `timestamp_ms` columns.
   */
  sqliteTimestampFormat?: "iso8601" | "unixepoch-ms";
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

function mergePgPoolConfig(
  url: string,
  poolConfig: Record<string, unknown> | undefined,
  sessionUtc: boolean,
): Record<string, unknown> {
  const base: Record<string, unknown> = { ...(poolConfig ?? {}), connectionString: url };
  if (!sessionUtc) {
    return base;
  }
  const existing = typeof base.options === "string" ? base.options.trim() : "";
  if (/timezone\s*=/i.test(existing)) {
    return base;
  }
  const tz = "-c timezone=UTC";
  return { ...base, options: existing ? `${existing} ${tz}` : tz };
}

async function buildAdapter(
  dialect: AppDbDialect,
  url: string,
  pgPoolConfig?: Record<string, unknown>,
  pgSessionTimezoneUtc = true,
  pgSchema?: string,
  sqliteTimestampFormat: "iso8601" | "unixepoch-ms" = "unixepoch-ms",
): Promise<unknown> {
  if (dialect === "pgsql") {
    const { PrismaPg } = await import("@prisma/adapter-pg");
    const pool = mergePgPoolConfig(url, pgPoolConfig, pgSessionTimezoneUtc) as ConstructorParameters<
      typeof PrismaPg
    >[0];
    const adapterMeta = pgSchema ? { schema: pgSchema } : undefined;
    return new PrismaPg(pool, adapterMeta);
  }
  const { PrismaBetterSqlite3 } = await import("@prisma/adapter-better-sqlite3");
  const fileUrl = sqliteFileUrl(url);
  return new PrismaBetterSqlite3({ url: fileUrl }, { timestampFormat: sqliteTimestampFormat });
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
      adapter = await buildAdapter(
        "pgsql",
        url,
        options.pgPoolConfig,
        options.pgSessionTimezoneUtc ?? true,
        options.pgSchema,
        options.sqliteTimestampFormat ?? "unixepoch-ms",
      );
    }
  } else {
    const raw = options.url?.trim() || defaultSqlitePath();
    const file = raw.replace(/^file:/, "");
    mkdirSync(path.dirname(file), { recursive: true });
    location = file;
    if (!adapter) {
      adapter = await buildAdapter(
        "sqlite",
        raw.startsWith("file:") ? raw : sqliteFileUrl(file),
        undefined,
        true,
        undefined,
        options.sqliteTimestampFormat ?? "unixepoch-ms",
      );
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