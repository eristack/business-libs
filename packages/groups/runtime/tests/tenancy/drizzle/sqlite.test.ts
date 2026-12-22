import { existsSync } from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { canUseBetterSqlite, createTestSqliteDb } from "@internal/test-harness";
import { createTenantRuntime } from "../../../src/tenancy/core/index.js";
import {
  createDrizzleTenantStore,
  ensureTenancyRegistry,
  sqliteFilePerTenant,
  sqliteMemoryPerTenant,
} from "../../../src/tenancy/drizzle/index.js";
import {
  copyDir,
  FIXTURES,
  insertItem,
  readRuntimeAreas,
  removeDir,
  selectItems,
  tempDir,
  tenantKey,
  writeRuntimeAreas,
} from "./helpers.js";

describe.skipIf(!canUseBetterSqlite())("tenancy drizzle sqlite", () => {
  const dirs: string[] = [];

  afterEach(() => {
    for (const dir of dirs) removeDir(dir);
    dirs.length = 0;
  });

  async function setupFileRuntime(
    migrationsFolder: string,
    registry = createTestSqliteDb(),
  ) {
    const dir = tempDir("tenancy-sqlite-");
    dirs.push(dir);
    await ensureTenancyRegistry(registry.db, "sqlite");
    const store = createDrizzleTenantStore({ dialect: "sqlite", db: registry.db });
    const storage = sqliteFilePerTenant({
      dir: path.join(dir, "tenants"),
      migrationsFolder,
    });
    const runtime = createTenantRuntime({
      store,
      storage,
      build: (handle, key) => ({ db: handle.db, sqlite: handle.sqlite, key }),
    });
    return { dir, registry, store, storage, runtime };
  }

  it("isolates tenant rows and runtime stores", async () => {
    const { registry, runtime } = await setupFileRuntime(
      path.join(FIXTURES, "migrations-sqlite"),
    );
    try {
      await runtime.provision({ key: "acme", name: "Acme" }, async (ctx) => {
        await insertItem(ctx.db, "sqlite", "1", "from-acme");
        await writeRuntimeAreas(ctx.db, "sqlite", "acme");
      });
      await runtime.provision({ key: "beta", name: "Beta" });

      const acme = await runtime.get(tenantKey("acme"));
      const beta = await runtime.get(tenantKey("beta"));
      expect(await selectItems(acme.db, "sqlite")).toEqual([
        { id: "1", label: "from-acme" },
      ]);
      expect(await selectItems(beta.db, "sqlite")).toEqual([]);

      const acmeAreas = await readRuntimeAreas(acme.db, "sqlite", "acme");
      expect(acmeAreas.epoch).toBe(1);
      expect(acmeAreas.idem).not.toBeNull();
      expect(acmeAreas.outbox).not.toBeNull();
      expect(acmeAreas.backseat).not.toBeNull();

      const betaAreas = await readRuntimeAreas(beta.db, "sqlite", "acme");
      expect(betaAreas).toEqual({
        epoch: 0,
        idem: null,
        outbox: null,
        backseat: null,
      });
    } finally {
      await runtime.closeAll();
      registry.close();
    }
  });

  it("upgrades on first get of a new runtime", async () => {
    const work = tempDir("tenancy-sqlite-up-");
    dirs.push(work);
    const migrations = path.join(work, "migrations");
    copyDir(path.join(FIXTURES, "migrations-sqlite"), migrations);
    const tenantRoot = tempDir("tenancy-sqlite-files-");
    dirs.push(tenantRoot);
    const registry = createTestSqliteDb();
    await ensureTenancyRegistry(registry.db, "sqlite");
    const store = createDrizzleTenantStore({ dialect: "sqlite", db: registry.db });

    const makeRuntime = () => {
      const storage = sqliteFilePerTenant({
        dir: path.join(tenantRoot, "tenants"),
        migrationsFolder: migrations,
      });
      return createTenantRuntime({
        store,
        storage,
        build: (handle, key) => ({ db: handle.db, sqlite: handle.sqlite, key }),
      });
    };

    const first = makeRuntime();
    try {
      await first.provision({ key: "acme", name: "Acme" });
    } finally {
      await first.closeAll();
    }

    copyDir(path.join(FIXTURES, "migrations-sqlite-v2"), migrations);

    const second = makeRuntime();
    try {
      const ctx = await second.get(tenantKey("acme"));
      const cols = ctx.sqlite.prepare(`PRAGMA table_info(items)`).all() as Array<{
        name: string;
      }>;
      expect(cols.some((col) => col.name === "note")).toBe(true);
      const journal = ctx.sqlite
        .prepare(`SELECT count(*) AS n FROM __drizzle_migrations`)
        .get() as { n: number };
      expect(journal.n).toBe(2);
    } finally {
      await second.closeAll();
    }

    const third = makeRuntime();
    try {
      const ctx = await third.get(tenantKey("acme"));
      const journal = ctx.sqlite
        .prepare(`SELECT count(*) AS n FROM __drizzle_migrations`)
        .get() as { n: number };
      expect(journal.n).toBe(2);
    } finally {
      await third.closeAll();
      registry.close();
    }
  });

  it("migrateAll applies a pending migration once per tenant", async () => {
    const work = tempDir("tenancy-sqlite-all-");
    dirs.push(work);
    const migrations = path.join(work, "migrations");
    copyDir(path.join(FIXTURES, "migrations-sqlite"), migrations);
    const env = await setupFileRuntime(migrations);
    try {
      await env.runtime.provision({ key: "acme", name: "Acme" });
      await env.runtime.provision({ key: "beta", name: "Beta" });
      await env.runtime.provision({ key: "gamma", name: "Gamma" });
      await env.runtime.closeAll();
      copyDir(path.join(FIXTURES, "migrations-sqlite-v2"), migrations);
      const report = await env.runtime.migrateAll({ concurrency: 2 });
      expect(report.map((row) => row.applied).sort()).toEqual([1, 1, 1]);
    } finally {
      await env.runtime.closeAll();
      env.registry.close();
    }
  });

  it("reset reseeds and remove deletes files", async () => {
    const { dir, registry, runtime } = await setupFileRuntime(
      path.join(FIXTURES, "migrations-sqlite"),
    );
    const tenantDir = path.join(dir, "tenants");
    try {
      await runtime.provision({ key: "acme", name: "Acme" }, async (ctx) => {
        await insertItem(ctx.db, "sqlite", "1", "seed");
      });
      await runtime.reset(tenantKey("acme"), async (ctx) => {
        await insertItem(ctx.db, "sqlite", "2", "reseed");
      });
      const ctx = await runtime.get(tenantKey("acme"));
      expect(await selectItems(ctx.db, "sqlite")).toEqual([
        { id: "2", label: "reseed" },
      ]);
      const journal = ctx.sqlite
        .prepare(`SELECT count(*) AS n FROM __drizzle_migrations`)
        .get() as { n: number };
      expect(journal.n).toBe(1);
      expect(existsSync(path.join(tenantDir, "acme.sqlite"))).toBe(true);

      await runtime.remove(tenantKey("acme"));
      expect(existsSync(path.join(tenantDir, "acme.sqlite"))).toBe(false);
      expect(existsSync(path.join(tenantDir, "acme.sqlite-wal"))).toBe(false);
      expect(existsSync(path.join(tenantDir, "acme.sqlite-shm"))).toBe(false);
    } finally {
      await runtime.closeAll();
      registry.close();
    }
  });
});

describe.skipIf(!canUseBetterSqlite())("sqliteMemoryPerTenant", () => {
  it("keeps data across close and connect, then dispose frees it", async () => {
    const storage = sqliteMemoryPerTenant({
      migrationsFolder: path.join(FIXTURES, "migrations-sqlite"),
    });
    const key = tenantKey("acme");
    await storage.create(key);
    await storage.migrate(key);
    const first = await storage.connect(key);
    await insertItem(first.db, "sqlite", "1", "keep");
    await storage.close(first);
    const second = await storage.connect(key);
    expect(await selectItems(second.db, "sqlite")).toEqual([
      { id: "1", label: "keep" },
    ]);
    await storage.dispose();
    expect(() => second.sqlite.prepare("select 1").get()).toThrow();
  });
});
