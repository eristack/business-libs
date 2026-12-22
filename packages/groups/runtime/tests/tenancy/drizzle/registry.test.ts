import { afterAll, describe, expect, it } from "vitest";
import { canUseBetterSqlite, createTestSqliteDb } from "@internal/test-harness";
import { parseTenantKey } from "../../../src/tenancy/core/index.js";
import {
  createDrizzleTenantStore,
  ensureTenancyRegistry,
} from "../../../src/tenancy/drizzle/index.js";
import { randomPrefix } from "./helpers.js";

const pgUrl = process.env.ERISTACK_PRISMA_TEST_PG_URL;
const registryPrefix = `tn${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

function sample(key: string, name: string, meta: Record<string, unknown> = {}) {
  const stamp = "2026-01-02T03:04:05.000Z";
  return {
    key: parseTenantKey(key),
    name,
    status: "active" as const,
    createdAt: stamp,
    updatedAt: stamp,
    meta,
  };
}

async function exerciseStore(
  dialect: "pgsql" | "sqlite",
  db: Parameters<typeof createDrizzleTenantStore>[0]["db"],
  prefix: string,
) {
  await ensureTenancyRegistry(db, dialect, prefix);
  await ensureTenancyRegistry(db, dialect, prefix);
  const store = createDrizzleTenantStore({ dialect, db, prefix });

  await store.put(sample("beta-co", "Beta", { n: 1 }));
  await store.put(sample("acme", "Acme", { plan: "gold" }));
  expect(await store.get(parseTenantKey("acme"))).toMatchObject({
    key: "acme",
    name: "Acme",
    meta: { plan: "gold" },
  });

  await store.put({
    ...sample("acme", "Acme Updated", { plan: "plat" }),
    updatedAt: "2026-02-03T04:05:06.000Z",
  });
  const upserted = await store.get(parseTenantKey("acme"));
  expect(upserted?.name).toBe("Acme Updated");
  expect(upserted?.meta).toEqual({ plan: "plat" });
  expect(upserted?.createdAt).toBe("2026-01-02T03:04:05.000Z");
  expect(upserted?.updatedAt).toBe("2026-02-03T04:05:06.000Z");

  const listed = await store.list();
  expect(listed.map((row) => row.key)).toEqual(["acme", "beta-co"]);

  await store.remove(parseTenantKey("beta-co"));
  expect(await store.get(parseTenantKey("beta-co"))).toBeNull();
}

describe.skipIf(!canUseBetterSqlite())("tenancy drizzle registry sqlite", () => {
  it("put/get/upsert/list/remove and ensureTenancyRegistry", async () => {
    const handle = createTestSqliteDb();
    try {
      await exerciseStore("sqlite", handle.db, "tenancy");
      const raw = handle.sqlite
        .prepare(
          `SELECT key, name, status, created_at, updated_at, meta_json FROM tenancy_tenants WHERE key = ?`,
        )
        .get("acme") as Record<string, unknown>;
      expect(raw).toMatchObject({
        key: "acme",
        name: "Acme Updated",
        status: "active",
        created_at: "2026-01-02T03:04:05.000Z",
        updated_at: "2026-02-03T04:05:06.000Z",
      });
      expect(JSON.parse(String(raw.meta_json))).toEqual({ plan: "plat" });
    } finally {
      handle.close();
    }
  });
});

describe.skipIf(!pgUrl)("tenancy drizzle registry postgres", () => {
  let pool: { query: (sql: string, params?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>; end: () => Promise<void> } | undefined;

  afterAll(async () => {
    if (!pool) return;
    await pool.query(`DROP TABLE IF EXISTS "${registryPrefix}_tenants"`);
    await pool.end();
  });

  it("put/get/upsert/list/remove and ensureTenancyRegistry", async () => {
    const pg = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    const Pool = pg.Pool ?? pg.default.Pool;
    pool = new Pool({ connectionString: pgUrl });
    const db = drizzle(pool as never);
    await exerciseStore("pgsql", db, registryPrefix);

    const raw = await pool.query(
      `SELECT key, name, status, created_at, updated_at, meta_json FROM "${registryPrefix}_tenants" WHERE key = $1`,
      ["acme"],
    );
    expect(raw.rows[0]).toMatchObject({
      key: "acme",
      name: "Acme Updated",
      status: "active",
    });
    expect(JSON.parse(String(raw.rows[0]?.meta_json))).toEqual({ plan: "plat" });
    expect(raw.rows[0]?.created_at).toBeTruthy();
    expect(raw.rows[0]?.updated_at).toBeTruthy();
    expect(raw.rows[0]?.meta_json).toBeTruthy();
  });
});
