import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

export interface SqlRunner {
  query(text: string, params?: unknown[]): Promise<Record<string, unknown>[]>;
}

/** Local Postgres (dev, tests) talks plain TCP via `pg`; everything else is Neon over HTTP. */
export function isLocalDatabaseUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname;
    return host === "localhost" || host === "127.0.0.1" || host === "::1" || host === "[::1]" || host === "";
  } catch {
    return false;
  }
}

const pools = new Map<string, Pool>();

function poolFor(url: string): Pool {
  let pool = pools.get(url);
  if (!pool) {
    pool = new Pool({ connectionString: url, max: 5 });
    pools.set(url, pool);
  }
  return pool;
}

export function createSqlRunner(url: string): SqlRunner {
  if (isLocalDatabaseUrl(url)) {
    const pool = poolFor(url);
    return {
      async query(text, params) {
        const result = await pool.query(text, (params ?? []) as unknown[]);
        return result.rows as Record<string, unknown>[];
      },
    };
  }
  const sql = neon(url);
  return {
    async query(text, params) {
      return (await sql.query(text, params ?? [])) as Record<string, unknown>[];
    },
  };
}

/** Drizzle instance for the typed public blog store. */
export function createDrizzle<TSchema extends Record<string, unknown>>(
  url: string,
  schema: TSchema,
) {
  if (isLocalDatabaseUrl(url)) {
    return drizzlePg(poolFor(url), { schema });
  }
  return drizzleNeon(neon(url), { schema });
}
