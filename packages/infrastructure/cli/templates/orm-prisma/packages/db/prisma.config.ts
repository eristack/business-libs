import { defineConfig } from "prisma/config";
import { defineEristackPrismaConfig } from "@eristack/prisma/schema";

function sqliteUrl(): string {
  const fromEnv = process.env.SQLITE_PATH?.trim() || process.env.SQLITE_URL?.trim();
  if (fromEnv) {
    return fromEnv.startsWith("file:") ? fromEnv : `file:${fromEnv}`;
  }
  return "file:./data/app.sqlite";
}

function postgresUrl(): string {
  const raw = process.env.DATABASE_URL?.trim() ?? "";
  if (!raw) return "";
  try {
    const url = new URL(raw);
    if (!url.username) {
      url.username = process.env.PGUSER?.trim() || process.env.USER?.trim() || "";
    }
    return url.toString();
  } catch {
    return raw;
  }
}

function isPostgres(): boolean {
  const dialect = process.env.APP_DB_DIALECT?.trim();
  if (dialect === "pgsql" || dialect === "postgres" || dialect === "postgresql") {
    return true;
  }
  const url = process.env.DATABASE_URL?.trim() ?? "";
  return url.startsWith("postgres://") || url.startsWith("postgresql://");
}

const folder = "prisma/schema";
const postgres = isPostgres();

export default defineConfig({
  ...defineEristackPrismaConfig({
    schemaFolder: folder,
    url: postgres ? postgresUrl() : sqliteUrl(),
    urlEnv: postgres ? "DATABASE_URL" : "SQLITE_URL",
  }),
  migrations: {
    path: postgres ? "prisma/migrations/pg" : "prisma/migrations/sqlite",
  },
});
