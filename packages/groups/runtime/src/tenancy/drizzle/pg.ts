import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import type { Pool, PoolClient } from "pg";
import { parseTenantKey, type TenantKey } from "../core/keys.js";
import type { TenantStorage } from "../core/types.js";
import { assertMigrationsAreTenantSafe } from "./guard.js";

export type PgTenantHandle = {
  db: NodePgDatabase;
  pool: Pool;
};

/** Fixed int32 namespace for tenant advisory locks (`pg_advisory_lock`). */
const TENANT_LOCK_NAMESPACE = 0x54454e54; // "TENT"

function quoteIdent(name: string): string {
  return `"${name.replaceAll('"', '""')}"`;
}

async function loadPg(): Promise<{ Pool: typeof import("pg").Pool }> {
  const mod = await import("pg");
  return { Pool: mod.Pool ?? mod.default.Pool };
}

async function loadDrizzle(): Promise<typeof import("drizzle-orm/node-postgres")> {
  return import("drizzle-orm/node-postgres");
}

async function loadMigrator(): Promise<
  typeof import("drizzle-orm/node-postgres/migrator")
> {
  return import("drizzle-orm/node-postgres/migrator");
}

export function pgSchemaPerTenant(opts: {
  url: string;
  migrationsFolder: string;
  schemaPrefix?: string;
  poolMax?: number;
  controlPoolMax?: number;
  /** Connections reserved for per-tenant locks (default 8): caps concurrent provisioning/migration per instance. */
  lockPoolMax?: number;
  applicationName?: string;
}): TenantStorage<PgTenantHandle> & {
  schemaFor(key: string): string;
  dispose(): Promise<void>;
} {
  const schemaPrefix = opts.schemaPrefix ?? "t_";
  const poolMax = opts.poolMax ?? 2;
  const controlPoolMax = opts.controlPoolMax ?? 4;
  const lockPoolMax = opts.lockPoolMax ?? 8;
  const applicationName = opts.applicationName;

  let controlPool: Pool | undefined;
  // Locks live in their own pool. A lock holder keeps its connection for the whole
  // critical section and the work inside needs control-pool connections; sharing one
  // pool let N concurrent lock holders starve their own work and deadlock.
  let lockPool: Pool | undefined;
  const tenantPools = new Set<Pool>();
  let migrationsSafe: Promise<void> | undefined;

  // Distinct keys can theoretically collide after hyphen→underscore mapping
  // if a custom schemaPrefix is chosen poorly; this adapter does not detect that.

  function schemaFor(key: string): string {
    const parsed = parseTenantKey(key);
    return `${schemaPrefix}${parsed.replaceAll("-", "_")}`;
  }

  function searchPathOption(schema: string): string {
    return `-c search_path=${quoteIdent(schema)}`;
  }

  // An idle connection that drops (database restart, network) makes `pg` emit "error" on the
  // pool; with no listener Node treats it as uncaught and the process dies. The pool discards
  // the broken client and the next query opens a new one.
  function swallowIdleErrors(pool: Pool): Pool {
    pool.on("error", () => {});
    return pool;
  }

  async function getControlPool(): Promise<Pool> {
    if (controlPool) return controlPool;
    const pg = await loadPg();
    controlPool = swallowIdleErrors(
      new pg.Pool({
        connectionString: opts.url,
        max: controlPoolMax,
        application_name: applicationName,
      }),
    );
    return controlPool;
  }

  async function getLockPool(): Promise<Pool> {
    if (lockPool) return lockPool;
    const pg = await loadPg();
    lockPool = swallowIdleErrors(
      new pg.Pool({
        connectionString: opts.url,
        max: lockPoolMax,
        application_name: applicationName,
      }),
    );
    return lockPool;
  }

  async function openTenantPool(
    schema: string,
    max: number,
  ): Promise<Pool> {
    const pg = await loadPg();
    const pool = swallowIdleErrors(
      new pg.Pool({
        connectionString: opts.url,
        max,
        options: searchPathOption(schema),
        application_name: applicationName,
      }),
    );
    tenantPools.add(pool);
    return pool;
  }

  async function ensureMigrationsSafe(): Promise<void> {
    if (!migrationsSafe) {
      migrationsSafe = Promise.resolve().then(() => {
        assertMigrationsAreTenantSafe(opts.migrationsFolder);
      });
    }
    await migrationsSafe;
  }

  async function journalCount(schema: string): Promise<number> {
    const pool = await getControlPool();
    const exists = await pool.query(
      `select 1 from information_schema.tables
       where table_schema = $1 and table_name = '__drizzle_migrations'`,
      [schema],
    );
    if (exists.rowCount === 0) return 0;
    const counted = await pool.query(
      `select count(*)::int as n from ${quoteIdent(schema)}.__drizzle_migrations`,
    );
    return Number(counted.rows[0]?.n ?? 0);
  }

  return {
    schemaFor,

    async connect(key) {
      const schema = schemaFor(key);
      const pool = await openTenantPool(schema, poolMax);
      const { drizzle } = await loadDrizzle();
      return { db: drizzle(pool), pool };
    },

    async close(handle) {
      tenantPools.delete(handle.pool);
      await handle.pool.end();
    },

    async create(key) {
      const schema = schemaFor(key);
      const pool = await getControlPool();
      await pool.query(`CREATE SCHEMA IF NOT EXISTS ${quoteIdent(schema)}`);
    },

    async migrate(key) {
      await ensureMigrationsSafe();
      const schema = schemaFor(key);
      const control = await getControlPool();
      await control.query(`CREATE SCHEMA IF NOT EXISTS ${quoteIdent(schema)}`);
      const before = await journalCount(schema);
      const pool = await openTenantPool(schema, 1);
      try {
        const { drizzle } = await loadDrizzle();
        const { migrate } = await loadMigrator();
        const db = drizzle(pool);
        await migrate(db, {
          migrationsFolder: opts.migrationsFolder,
          migrationsSchema: schema,
        });
      } finally {
        tenantPools.delete(pool);
        await pool.end();
      }
      const after = await journalCount(schema);
      return { applied: after - before };
    },

    async drop(key) {
      const schema = schemaFor(key);
      const pool = await getControlPool();
      await pool.query(`DROP SCHEMA IF EXISTS ${quoteIdent(schema)} CASCADE`);
    },

    async withLock<T>(key: TenantKey, fn: () => Promise<T>): Promise<T> {
      const schema = schemaFor(key);
      const pool = await getLockPool();
      const client: PoolClient = await pool.connect();
      let discard: Error | undefined;
      try {
        await client.query("select pg_advisory_lock($1, hashtext($2))", [
          TENANT_LOCK_NAMESPACE,
          schema,
        ]);
        try {
          return await fn();
        } finally {
          try {
            await client.query("select pg_advisory_unlock($1, hashtext($2))", [
              TENANT_LOCK_NAMESPACE,
              schema,
            ]);
          } catch (error) {
            // Never return a connection that may still hold the lock to the pool: closing
            // it ends the session, which releases the advisory lock.
            discard = error instanceof Error ? error : new Error(String(error));
          }
        }
      } finally {
        client.release(discard);
      }
    },

    async dispose() {
      const pending = [...tenantPools];
      tenantPools.clear();
      await Promise.all(pending.map((pool) => pool.end()));
      for (const pool of [controlPool, lockPool]) {
        if (pool) await pool.end();
      }
      controlPool = undefined;
      lockPool = undefined;
    },
  };
}
