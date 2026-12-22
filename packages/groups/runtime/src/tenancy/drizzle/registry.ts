import { asc, eq } from "drizzle-orm";
import { parseTenantKey, type TenantKey } from "../core/keys.js";
import type { TenantRecord, TenantStatus, TenantStore } from "../core/types.js";
import { createTenancyTables, type DrizzleDialect } from "./tables.js";

type Db = {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- drizzle db union across dialects
  select: (...args: any[]) => any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- drizzle db union across dialects
  insert: (...args: any[]) => any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- drizzle db union across dialects
  delete: (...args: any[]) => any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- drizzle db union across dialects
  execute?: (...args: any[]) => any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- drizzle db union across dialects
  run?: (...args: any[]) => any;
};

function quoteIdent(name: string): string {
  return `"${name.replaceAll('"', '""')}"`;
}

function registryDdl(dialect: DrizzleDialect, prefix: string): string {
  const table = quoteIdent(`${prefix}_tenants`);
  if (dialect === "pgsql") {
    return `CREATE TABLE IF NOT EXISTS ${table} (
      "key" text PRIMARY KEY NOT NULL,
      "name" text NOT NULL,
      "status" text NOT NULL,
      "created_at" timestamp with time zone NOT NULL,
      "updated_at" timestamp with time zone NOT NULL,
      "meta_json" text NOT NULL
    )`;
  }
  return `CREATE TABLE IF NOT EXISTS ${table} (
    "key" text PRIMARY KEY NOT NULL,
    "name" text NOT NULL,
    "status" text NOT NULL,
    "created_at" text NOT NULL,
    "updated_at" text NOT NULL,
    "meta_json" text NOT NULL
  )`;
}

function asIsoTimestamp(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  const raw = String(value);
  const parsed = Date.parse(raw);
  if (!Number.isFinite(parsed)) return raw;
  // Keep already-ISO strings from SQLite; normalize Postgres timestamptz text.
  if (raw.includes("T")) return raw;
  return new Date(parsed).toISOString();
}

function rowToRecord(row: Record<string, unknown>): TenantRecord {
  const metaRaw = row.metaJson == null ? "{}" : String(row.metaJson);
  let meta: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse(metaRaw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      meta = parsed as Record<string, unknown>;
    }
  } catch {
    meta = {};
  }
  return {
    key: parseTenantKey(String(row.key)),
    name: String(row.name),
    status: String(row.status) as TenantStatus,
    createdAt: asIsoTimestamp(row.createdAt),
    updatedAt: asIsoTimestamp(row.updatedAt),
    meta,
  };
}

export async function ensureTenancyRegistry(
  db: Db,
  dialect: DrizzleDialect,
  prefix = "tenancy",
): Promise<void> {
  const ddl = registryDdl(dialect, prefix);
  if (dialect === "pgsql") {
    if (!db.execute) {
      throw new Error("ensureTenancyRegistry(pgsql) requires db.execute");
    }
    const { sql } = await import("drizzle-orm");
    await db.execute(sql.raw(ddl));
    return;
  }
  if (!db.run) {
    throw new Error("ensureTenancyRegistry(sqlite) requires db.run");
  }
  const { sql } = await import("drizzle-orm");
  db.run(sql.raw(ddl));
}

export function createDrizzleTenantStore(opts: {
  dialect: DrizzleDialect;
  db: Db;
  prefix?: string;
}): TenantStore {
  const tables = createTenancyTables(opts.dialect, opts.prefix ?? "tenancy");
  const db = opts.db;
  const tenants = tables.tenants;

  return {
    async get(key) {
      const parsed = parseTenantKey(key);
      const rows = await db
        .select()
        .from(tenants)
        .where(eq(tenants.key, parsed))
        .limit(1);
      const row = rows[0] as Record<string, unknown> | undefined;
      return row ? rowToRecord(row) : null;
    },

    async list() {
      const rows = (await db
        .select()
        .from(tenants)
        .orderBy(asc(tenants.key))) as Record<string, unknown>[];
      return rows.map(rowToRecord);
    },

    async put(record) {
      const parsed = parseTenantKey(record.key);
      const values = {
        key: parsed,
        name: record.name,
        status: record.status,
        createdAt: record.createdAt,
        updatedAt: record.updatedAt,
        metaJson: JSON.stringify(record.meta ?? {}),
      };
      await db
        .insert(tenants)
        .values(values)
        .onConflictDoUpdate({
          target: tenants.key,
          set: {
            name: values.name,
            status: values.status,
            createdAt: values.createdAt,
            updatedAt: values.updatedAt,
            metaJson: values.metaJson,
          },
        });
    },

    async remove(key: TenantKey) {
      const parsed = parseTenantKey(key);
      await db.delete(tenants).where(eq(tenants.key, parsed));
    },
  };
}
