import { parseTenantKey, type TenantKey } from "../core/keys.js";
import { createMemoryTenantStore } from "../core/memory-store.js";
import {
  createTenantRuntime,
  type TenantRuntime,
} from "../core/runtime.js";
import { signTenantHeaders } from "../core/signed.js";
import type { TenantStore } from "../core/types.js";
import {
  sqliteMemoryPerTenant,
  type SqliteTenantHandle,
} from "../drizzle/sqlite.js";

export type CreateTestTenancyOptions<Ctx> = {
  migrationsFolder: string;
  build: (handle: SqliteTenantHandle, key: TenantKey) => Ctx | Promise<Ctx>;
  now?: () => number;
};

export type TestTenancy<Ctx> = {
  runtime: TenantRuntime<Ctx>;
  store: TenantStore;
  storage: ReturnType<typeof sqliteMemoryPerTenant>;
  tenant(key: string, seed?: (ctx: Ctx) => Promise<void>): Promise<Ctx>;
  signedHeaders(
    key: string,
    secret: string,
  ): { "x-eristack-tenant": string; "x-eristack-tenant-sig": string };
  close(): Promise<void>;
};

/**
 * In-memory SQLite tenancy for application tests. No Postgres required.
 */
export function createTestTenancy<Ctx>(
  opts: CreateTestTenancyOptions<Ctx>,
): TestTenancy<Ctx> {
  const store = createMemoryTenantStore();
  const storage = sqliteMemoryPerTenant({
    migrationsFolder: opts.migrationsFolder,
  });
  const runtime = createTenantRuntime({
    store,
    storage,
    build: opts.build,
    now: opts.now,
  });

  return {
    runtime,
    store,
    storage,
    async tenant(key, seed) {
      const parsed = parseTenantKey(key);
      const existing = await store.get(parsed);
      if (!existing) {
        await runtime.provision({ key: parsed, name: parsed }, seed);
      }
      return runtime.get(parsed);
    },
    signedHeaders(key, secret) {
      return signTenantHeaders({
        secret,
        tenant: parseTenantKey(key),
        nowMs: opts.now?.(),
      });
    },
    async close() {
      await runtime.closeAll();
      await storage.dispose();
    },
  };
}
