import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { resolveAppDbDialect, type AppDbDialect } from "@eristack/drizzle";
import { createTenantRuntime, type TenantRuntime } from "@eristack/runtime/tenancy";
import {
  createDrizzleTenantStore,
  ensureTenancyRegistry,
  pgSchemaPerTenant,
  sqliteFilePerTenant,
} from "@eristack/runtime/tenancy/drizzle";
import Database from "better-sqlite3";
import { drizzle as drizzleSqlite } from "drizzle-orm/better-sqlite3";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import type { AppDatabase } from "./client.js";

const here = path.dirname(fileURLToPath(import.meta.url));

export type TenantHandle = {
  db: AppDatabase;
};

export type TenancyBoot = {
  dialect: AppDbDialect;
  location: string;
  runtime: TenantRuntime<TenantHandle>;
  ping: () => Promise<void>;
  close: () => Promise<void>;
};

function tenantMigrationsFolder(dialect: AppDbDialect): string {
  return dialect === "pgsql"
    ? path.join(here, "../drizzle/pg")
    : path.join(here, "../drizzle/sqlite");
}

function requireDatabaseUrl(): string {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) throw new Error("DATABASE_URL is required");
  return url;
}

export async function bootTenancy(): Promise<TenancyBoot> {
  const dialect = resolveAppDbDialect();
  const migrationsFolder = tenantMigrationsFolder(dialect);

  if (dialect === "sqlite") {
    const controlPath =
      process.env.SQLITE_PATH?.trim() ||
      path.join(process.cwd(), "data", "control.sqlite");
    mkdirSync(path.dirname(controlPath), { recursive: true });
    const sqlite = new Database(controlPath);
    const db = drizzleSqlite(sqlite);
    await ensureTenancyRegistry(db, "sqlite");
    const tenantDir =
      process.env.TENANCY_SQLITE_DIR?.trim() ||
      path.join(process.cwd(), "data", "tenants");
    mkdirSync(tenantDir, { recursive: true });
    const storage = sqliteFilePerTenant({ dir: tenantDir, migrationsFolder });
    const runtime = createTenantRuntime({
      store: createDrizzleTenantStore({ dialect: "sqlite", db }),
      storage,
      migrateOnFirstUse: true,
      build: (handle) => ({ db: handle.db as unknown as AppDatabase }),
    });
    return {
      dialect,
      location: controlPath,
      runtime,
      ping: async () => {
        sqlite.prepare("select 1").get();
      },
      close: async () => {
        await runtime.closeAll();
        sqlite.close();
      },
    };
  }

  const url = requireDatabaseUrl();
  const pool = new Pool({ connectionString: url });
  const db = drizzlePg(pool);
  await ensureTenancyRegistry(db, "pgsql");
  const storage = pgSchemaPerTenant({ url, migrationsFolder });
  const runtime = createTenantRuntime({
    store: createDrizzleTenantStore({ dialect: "pgsql", db }),
    storage,
    migrateOnFirstUse: true,
    build: (handle) => ({ db: handle.db as unknown as AppDatabase }),
  });
  return {
    dialect,
    location: url.replace(/:[^:@/]+@/, ":***@"),
    runtime,
    ping: async () => {
      await pool.query("select 1");
    },
    close: async () => {
      await runtime.closeAll();
      await storage.dispose();
      await pool.end();
    },
  };
}
