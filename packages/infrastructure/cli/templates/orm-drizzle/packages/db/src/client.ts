import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { openDrizzle, resolveAppDbDialect, type AppDbDialect } from "@eristack/drizzle";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { appSchema } from "./schema.js";

const here = path.dirname(fileURLToPath(import.meta.url));

/** Query surface matches sqlite Drizzle; Postgres uses the same table names at runtime. */
export type AppDatabase = BetterSQLite3Database<typeof appSchema>;

export type AppDatabaseBoot = {
  db: AppDatabase;
  dialect: AppDbDialect;
  location: string;
  close: () => Promise<void>;
};

export async function bootAppDatabase(
  sqlitePath = process.env.SQLITE_PATH,
): Promise<AppDatabaseBoot> {
  const dialect = resolveAppDbDialect();
  const file =
    sqlitePath?.trim() || path.join(process.cwd(), "data", "app.sqlite");
  if (dialect === "sqlite") {
    mkdirSync(path.dirname(file), { recursive: true });
  }
  const opened = await openDrizzle({
    schema: appSchema,
    dialect,
    sqlitePath: file,
    migrationsFolder: {
      sqlite: path.join(here, "../drizzle/sqlite"),
      pgsql: path.join(here, "../drizzle/pg"),
    },
  });
  return {
    db: opened.db as unknown as AppDatabase,
    dialect: opened.dialect,
    location: opened.location,
    close: opened.close,
  };
}
