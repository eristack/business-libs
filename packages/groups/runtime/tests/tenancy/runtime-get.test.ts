import { afterEach, describe, expect, it } from "vitest";

import {
  createMemoryTenantStore,
  createTenantRuntime,
  parseTenantKey,
  TenantBusyError,
  TenantNotFoundError,
  TenantSuspendedError,
  type TenantRecord,
} from "../../src/tenancy/index.js";
import { countCalls, createFakeTenantStorage } from "./helpers.js";

const acme = parseTenantKey("acme");

type Ctx = { key: string; handleId: number };

async function seedRecord(
  store: ReturnType<typeof createMemoryTenantStore>,
  status: TenantRecord["status"],
) {
  await store.put({
    key: acme,
    name: "Acme",
    status,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    meta: {},
  });
}

describe("tenant runtime get", () => {
  const runtimes: Array<{ closeAll(): Promise<void> }> = [];

  afterEach(async () => {
    await Promise.all(runtimes.splice(0).map((runtime) => runtime.closeAll()));
  });

  function setup(opts?: { migrateOnFirstUse?: boolean }) {
    const store = createMemoryTenantStore();
    const storage = createFakeTenantStorage();
    let builds = 0;
    const runtime = createTenantRuntime({
      store,
      storage,
      migrateOnFirstUse: opts?.migrateOnFirstUse,
      build: async (handle, key) => {
        builds += 1;
        return { key, handleId: handle.id } satisfies Ctx;
      },
    });
    runtimes.push(runtime);
    return { store, storage, runtime, builds: () => builds };
  }

  it("throws TenantNotFoundError for an unknown or deleting tenant", async () => {
    const { store, runtime } = setup();
    await expect(runtime.get(acme)).rejects.toBeInstanceOf(TenantNotFoundError);
    await seedRecord(store, "deleting");
    try {
      await runtime.get(acme);
      throw new Error("expected not found");
    } catch (error) {
      expect(error).toBeInstanceOf(TenantNotFoundError);
      expect((error as TenantNotFoundError).status).toBe(404);
      expect((error as TenantNotFoundError).code).toBe("TENANT_NOT_FOUND");
    }
  });

  it("throws TenantSuspendedError and TenantBusyError for those statuses", async () => {
    const suspended = setup();
    await seedRecord(suspended.store, "suspended");
    await expect(suspended.runtime.get(acme)).rejects.toMatchObject({
      name: "TenantSuspendedError",
      status: 423,
      code: "TENANT_SUSPENDED",
    });
    await expect(suspended.runtime.get(acme)).rejects.toBeInstanceOf(
      TenantSuspendedError,
    );

    const busy = setup();
    await seedRecord(busy.store, "provisioning");
    await expect(busy.runtime.get(acme)).rejects.toBeInstanceOf(TenantBusyError);
    await expect(busy.runtime.get(acme)).rejects.toMatchObject({ status: 409 });
  });

  it("shares one connect/migrate/build across 10 concurrent gets", async () => {
    const { store, storage, runtime, builds } = setup();
    await seedRecord(store, "active");
    storage.delay("connect", 20);
    storage.delay("migrate", 20);

    const results = await Promise.all(
      Array.from({ length: 10 }, () => runtime.get(acme)),
    );

    expect(new Set(results.map((ctx) => ctx.handleId)).size).toBe(1);
    expect(countCalls(storage, "connect", acme)).toBe(1);
    expect(countCalls(storage, "migrate", acme)).toBe(1);
    expect(builds()).toBe(1);
  });

  it("closes the handle and retries after a failed build", async () => {
    const store = createMemoryTenantStore();
    const storage = createFakeTenantStorage();
    let builds = 0;
    const runtime = createTenantRuntime({
      store,
      storage,
      build: async (handle, key) => {
        builds += 1;
        if (builds === 1) throw new Error("build failed");
        return { key, handleId: handle.id } satisfies Ctx;
      },
    });
    runtimes.push(runtime);
    await seedRecord(store, "active");

    await expect(runtime.get(acme)).rejects.toThrow("build failed");
    expect(storage.openCount()).toBe(0);
    expect(countCalls(storage, "close")).toBe(1);

    const ctx = await runtime.get(acme);
    expect(ctx.key).toBe(acme);
    expect(builds).toBe(2);
    expect(countCalls(storage, "connect", acme)).toBe(2);
    expect(storage.openCount()).toBe(1);
  });

  it("skips migrate when migrateOnFirstUse is false", async () => {
    const { store, storage, runtime } = setup({ migrateOnFirstUse: false });
    await seedRecord(store, "active");
    await runtime.get(acme);
    expect(countCalls(storage, "connect", acme)).toBe(1);
    expect(countCalls(storage, "migrate", acme)).toBe(0);
  });
});
