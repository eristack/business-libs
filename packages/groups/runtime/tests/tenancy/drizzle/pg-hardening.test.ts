import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  createMemoryTenantStore,
  createTenantRuntime,
  parseTenantKey,
} from "../../../src/tenancy/core/index.js";
import { pgSchemaPerTenant } from "../../../src/tenancy/drizzle/index.js";
import { FIXTURES, randomPrefix } from "./helpers.js";

const pgUrl = process.env.ERISTACK_PRISMA_TEST_PG_URL;
const schemaPrefix = randomPrefix();
const keys = ["k-one", "k-two", "k-three", "k-four", "k-five", "k-six"];

describe.skipIf(!pgUrl)("tenancy drizzle postgres hardening", () => {
  const storages: Array<ReturnType<typeof pgSchemaPerTenant>> = [];

  afterAll(async () => {
    const pg = await import("pg");
    const Pool = pg.Pool ?? pg.default.Pool;
    const pool = new Pool({ connectionString: pgUrl });
    for (const key of keys) {
      await pool.query(`DROP SCHEMA IF EXISTS "${schemaPrefix}${key.replaceAll("-", "_")}" CASCADE`);
    }
    await pool.end();
    await Promise.all(storages.map((s) => s.dispose()));
  });

  function make(overrides: { controlPoolMax?: number; lockPoolMax?: number } = {}) {
    const storage = pgSchemaPerTenant({
      url: pgUrl!,
      migrationsFolder: path.join(FIXTURES, "migrations-pg"),
      schemaPrefix,
      ...overrides,
    });
    storages.push(storage);
    const runtime = createTenantRuntime({
      store: createMemoryTenantStore(),
      storage,
      build: (handle) => handle,
    });
    return { storage, runtime };
  }

  it("does not deadlock when concurrent lock holders outnumber the control pool", async () => {
    // One control connection: every lock holder needs it for the work inside the lock.
    const { runtime } = make({ controlPoolMax: 1 });
    await Promise.all(keys.map((key) => runtime.provision({ key, name: key })));
    const results = await runtime.migrateAll({ concurrency: 6 });
    expect(results).toHaveLength(keys.length);
    expect(results.every((r) => r.applied === 0)).toBe(true);
    await runtime.closeAll();
  }, 20_000);

  it("survives an error event on an idle tenant pool", async () => {
    const { storage } = make();
    await storage.create(parseTenantKey("k-one"));
    const handle = await storage.connect(parseTenantKey("k-one"));
    expect(handle.pool.listenerCount("error")).toBeGreaterThan(0);
    expect(() => handle.pool.emit("error", new Error("connection reset"))).not.toThrow();
    await storage.close(handle);
  });
});
