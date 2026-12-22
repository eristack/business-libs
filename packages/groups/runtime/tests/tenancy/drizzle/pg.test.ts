import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { createTenantRuntime } from "../../../src/tenancy/core/index.js";
import { TenantKeyError } from "../../../src/tenancy/core/errors.js";
import {
  createDrizzleTenantStore,
  ensureTenancyRegistry,
  pgSchemaPerTenant,
} from "../../../src/tenancy/drizzle/index.js";
import {
  copyDir,
  FIXTURES,
  insertItem,
  randomPrefix,
  readRuntimeAreas,
  removeDir,
  selectItems,
  tempDir,
  tenantKey,
  writeRuntimeAreas,
} from "./helpers.js";

const pgUrl = process.env.ERISTACK_PRISMA_TEST_PG_URL;
const schemaPrefix = randomPrefix();
const registryPrefix = `rg${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

describe.skipIf(!pgUrl)("tenancy drizzle postgres", () => {
  const createdKeys = new Set<string>();
  const tempDirs: string[] = [];
  let control:
    | {
        query: (
          sql: string,
          params?: unknown[],
        ) => Promise<{ rows: Record<string, unknown>[]; rowCount: number | null }>;
        end: () => Promise<void>;
      }
    | undefined;
  let registryDb: unknown;

  async function controlPool() {
    if (control) return control;
    const pg = await import("pg");
    const Pool = pg.Pool ?? pg.default.Pool;
    control = new Pool({ connectionString: pgUrl });
    return control;
  }

  async function registry() {
    if (registryDb) return registryDb;
    const pool = await controlPool();
    const { drizzle } = await import("drizzle-orm/node-postgres");
    registryDb = drizzle(pool as never);
    await ensureTenancyRegistry(
      registryDb as Parameters<typeof ensureTenancyRegistry>[0],
      "pgsql",
      registryPrefix,
    );
    return registryDb;
  }

  afterAll(async () => {
    const pool = await controlPool();
    for (const key of createdKeys) {
      const schema = `${schemaPrefix}${key.replaceAll("-", "_")}`;
      await pool.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    }
    await pool.query(`DROP TABLE IF EXISTS "${registryPrefix}_tenants"`);
    await pool.end();
    for (const dir of tempDirs) removeDir(dir);
  });

  async function makeStorage(migrationsFolder: string, applicationName?: string) {
    return pgSchemaPerTenant({
      url: pgUrl!,
      migrationsFolder,
      schemaPrefix,
      applicationName,
    });
  }

  async function makeRuntime(migrationsFolder: string, applicationName?: string) {
    const db = await registry();
    const store = createDrizzleTenantStore({
      dialect: "pgsql",
      db: db as Parameters<typeof createDrizzleTenantStore>[0]["db"],
      prefix: registryPrefix,
    });
    const storage = await makeStorage(migrationsFolder, applicationName);
    const runtime = createTenantRuntime({
      store,
      storage,
      build: (handle, key) => ({ db: handle.db, pool: handle.pool, key }),
    });
    return { store, storage, runtime };
  }

  it("isolates tenant rows and runtime stores", async () => {
    const { storage, runtime } = await makeRuntime(
      path.join(FIXTURES, "migrations-pg"),
    );
    createdKeys.add("acme");
    createdKeys.add("beta");
    try {
      await runtime.provision({ key: "acme", name: "Acme" }, async (ctx) => {
        await insertItem(ctx.db, "pgsql", "1", "from-acme");
        await writeRuntimeAreas(ctx.db, "pgsql", "acme");
      });
      await runtime.provision({ key: "beta", name: "Beta" });

      const acme = await runtime.get(tenantKey("acme"));
      const beta = await runtime.get(tenantKey("beta"));
      expect(await selectItems(acme.db, "pgsql")).toEqual([
        { id: "1", label: "from-acme" },
      ]);
      expect(await selectItems(beta.db, "pgsql")).toEqual([]);

      const acmeAreas = await readRuntimeAreas(acme.db, "pgsql", "acme");
      expect(acmeAreas.epoch).toBe(1);
      expect(acmeAreas.idem).not.toBeNull();
      expect(acmeAreas.outbox).not.toBeNull();
      expect(acmeAreas.backseat).not.toBeNull();

      const betaAreas = await readRuntimeAreas(beta.db, "pgsql", "acme");
      expect(betaAreas).toEqual({
        epoch: 0,
        idem: null,
        outbox: null,
        backseat: null,
      });
    } finally {
      await runtime.closeAll();
      await storage.dispose();
    }
  });

  it("provisions a tenant once across two runtimes", async () => {
    const db = await registry();
    const store = createDrizzleTenantStore({
      dialect: "pgsql",
      db: db as Parameters<typeof createDrizzleTenantStore>[0]["db"],
      prefix: registryPrefix,
    });
    const storage = await makeStorage(path.join(FIXTURES, "migrations-pg"));
    createdKeys.add("twin");
    let seeds = 0;
    const build = (handle: { db: unknown }, key: string) => ({ db: handle.db, key });
    const runtimeA = createTenantRuntime({ store, storage, build });
    const runtimeB = createTenantRuntime({ store, storage, build });
    try {
      await Promise.all([
        runtimeA.provision({ key: "twin", name: "Twin" }, async () => {
          seeds += 1;
        }),
        runtimeB.provision({ key: "twin", name: "Twin" }, async () => {
          seeds += 1;
        }),
      ]);
      expect(seeds).toBe(1);
      const pool = await controlPool();
      const schema = storage.schemaFor("twin");
      const schemas = await pool.query(
        `select schema_name from information_schema.schemata where schema_name = $1`,
        [schema],
      );
      expect(schemas.rows).toHaveLength(1);
      const journal = await pool.query(
        `select count(*)::int as n from "${schema}".__drizzle_migrations`,
      );
      expect(journal.rows[0]?.n).toBe(1);
    } finally {
      await runtimeA.closeAll();
      await runtimeB.closeAll();
      await storage.dispose();
    }
  });

  it("upgrades on first get of a new runtime", async () => {
    const work = tempDir("tenancy-pg-up-");
    tempDirs.push(work);
    const migrations = path.join(work, "migrations");
    copyDir(path.join(FIXTURES, "migrations-pg"), migrations);

    const first = await makeRuntime(migrations);
    createdKeys.add("upgrd");
    try {
      await first.runtime.provision({ key: "upgrd", name: "Upgrade" });
    } finally {
      await first.runtime.closeAll();
      await first.storage.dispose();
    }

    copyDir(path.join(FIXTURES, "migrations-pg-v2"), migrations);

    const second = await makeRuntime(migrations);
    try {
      await second.runtime.get(tenantKey("upgrd"));
      const pool = await controlPool();
      const schema = second.storage.schemaFor("upgrd");
      const cols = await pool.query(
        `select column_name from information_schema.columns
         where table_schema = $1 and table_name = 'items' and column_name = 'note'`,
        [schema],
      );
      expect(cols.rows).toHaveLength(1);
      const journal = await pool.query(
        `select count(*)::int as n from "${schema}".__drizzle_migrations`,
      );
      expect(journal.rows[0]?.n).toBe(2);
    } finally {
      await second.runtime.closeAll();
      await second.storage.dispose();
    }

    const third = await makeRuntime(migrations);
    try {
      await third.runtime.get(tenantKey("upgrd"));
      const pool = await controlPool();
      const schema = third.storage.schemaFor("upgrd");
      const journal = await pool.query(
        `select count(*)::int as n from "${schema}".__drizzle_migrations`,
      );
      expect(journal.rows[0]?.n).toBe(2);
    } finally {
      await third.runtime.closeAll();
      await third.storage.dispose();
    }
  });

  it("migrateAll applies a pending migration once per tenant", async () => {
    const work = tempDir("tenancy-pg-all-");
    tempDirs.push(work);
    const migrations = path.join(work, "migrations");
    copyDir(path.join(FIXTURES, "migrations-pg"), migrations);
    const env = await makeRuntime(migrations);
    createdKeys.add("mga");
    createdKeys.add("mgb");
    createdKeys.add("mgc");
    try {
      for (const record of await env.store.list()) {
        await env.runtime.remove(record.key);
      }
      await env.runtime.provision({ key: "mga", name: "A" });
      await env.runtime.provision({ key: "mgb", name: "B" });
      await env.runtime.provision({ key: "mgc", name: "C" });
      await env.runtime.closeAll();
      copyDir(path.join(FIXTURES, "migrations-pg-v2"), migrations);
      const report = await env.runtime.migrateAll({ concurrency: 2 });
      expect(report.map((row) => row.applied).sort()).toEqual([1, 1, 1]);
    } finally {
      await env.runtime.closeAll();
      await env.storage.dispose();
    }
  });

  it("closes every pool after closeAll and dispose", async () => {
    const applicationName = `tenancy-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const { storage, runtime } = await makeRuntime(
      path.join(FIXTURES, "migrations-pg"),
      applicationName,
    );
    createdKeys.add("hyg");
    await runtime.provision({ key: "hyg", name: "Hygiene" });
    await runtime.get(tenantKey("hyg"));
    await runtime.closeAll();
    await storage.dispose();

    const pg = await import("pg");
    const Client = pg.Client ?? pg.default.Client;
    const client = new Client({ connectionString: pgUrl });
    await client.connect();
    try {
      const result = await client.query(
        `select count(*)::int as n from pg_stat_activity where application_name = $1`,
        [applicationName],
      );
      expect(result.rows[0]?.n).toBe(0);
    } finally {
      await client.end();
    }
  });

  it("reset reseeds and remove drops the schema", async () => {
    const { storage, runtime } = await makeRuntime(
      path.join(FIXTURES, "migrations-pg"),
    );
    createdKeys.add("rst");
    try {
      await runtime.provision({ key: "rst", name: "Reset" }, async (ctx) => {
        await insertItem(ctx.db, "pgsql", "1", "seed");
      });
      await runtime.reset(tenantKey("rst"), async (ctx) => {
        await insertItem(ctx.db, "pgsql", "2", "reseed");
      });
      const ctx = await runtime.get(tenantKey("rst"));
      expect(await selectItems(ctx.db, "pgsql")).toEqual([
        { id: "2", label: "reseed" },
      ]);
      const pool = await controlPool();
      const schema = storage.schemaFor("rst");
      const journal = await pool.query(
        `select count(*)::int as n from "${schema}".__drizzle_migrations`,
      );
      expect(journal.rows[0]?.n).toBe(1);
      const present = await pool.query(
        `select schema_name from information_schema.schemata where schema_name = $1`,
        [schema],
      );
      expect(present.rows).toHaveLength(1);

      await runtime.remove(tenantKey("rst"));
      const gone = await pool.query(
        `select schema_name from information_schema.schemata where schema_name = $1`,
        [schema],
      );
      expect(gone.rows).toHaveLength(0);
    } finally {
      await runtime.closeAll();
      await storage.dispose();
    }
  });

  it("maps hyphenated keys and rejects malicious raw keys", async () => {
    const storage = await makeStorage(path.join(FIXTURES, "migrations-pg"));
    createdKeys.add("a-b");
    try {
      expect(storage.schemaFor("a-b")).toBe(`${schemaPrefix}a_b`);
      await storage.create("a-b");
      const pool = await controlPool();
      const present = await pool.query(
        `select schema_name from information_schema.schemata where schema_name = $1`,
        [`${schemaPrefix}a_b`],
      );
      expect(present.rows).toHaveLength(1);

      await expect(
        storage.create('x"; drop schema public; --'),
      ).rejects.toBeInstanceOf(TenantKeyError);
      const publicSchema = await pool.query(
        `select schema_name from information_schema.schemata where schema_name = 'public'`,
      );
      expect(publicSchema.rows).toHaveLength(1);
    } finally {
      await storage.drop("a-b").catch(() => undefined);
      await storage.dispose();
    }
  });
});
