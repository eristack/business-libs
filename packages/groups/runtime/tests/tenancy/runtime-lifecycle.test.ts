import { afterEach, describe, expect, it } from "vitest";

import {
  createMemoryTenantStore,
  createTenantRuntime,
  parseTenantKey,
  TenantNotFoundError,
} from "../../src/tenancy/index.js";
import { countCalls, createFakeTenantStorage } from "./helpers.js";

const acme = parseTenantKey("acme");
const alpha = parseTenantKey("alpha");
const bravo = parseTenantKey("bravo");
const charlie = parseTenantKey("charlie");
const delta = parseTenantKey("delta");

describe("tenant runtime provision, reset, and remove", () => {
  const runtimes: Array<{ closeAll(): Promise<void> }> = [];

  afterEach(async () => {
    await Promise.all(runtimes.splice(0).map((runtime) => runtime.closeAll()));
  });

  it("shares one create/migrate/seed across concurrent provision calls", async () => {
    const store = createMemoryTenantStore();
    const storage = createFakeTenantStorage();
    storage.delay("create", 20);
    let seeds = 0;
    const runtime = createTenantRuntime({
      store,
      storage,
      build: async (_handle, key) => ({ key }),
    });
    runtimes.push(runtime);

    const seed = async () => {
      seeds += 1;
    };
    const [first, second] = await Promise.all([
      runtime.provision({ key: "acme", name: "Acme" }, seed),
      runtime.provision({ key: "acme", name: "Acme" }, seed),
    ]);

    expect(first.status).toBe("active");
    expect(second.status).toBe("active");
    expect(countCalls(storage, "create", acme)).toBe(1);
    expect(countCalls(storage, "migrate", acme)).toBe(1);
    expect(seeds).toBe(1);
  });

  it("returns the active record on a second provision without creating again", async () => {
    const store = createMemoryTenantStore();
    const storage = createFakeTenantStorage();
    let seeds = 0;
    const runtime = createTenantRuntime({
      store,
      storage,
      build: async (_handle, key) => ({ key }),
    });
    runtimes.push(runtime);

    const first = await runtime.provision({ key: "acme", name: "Acme" }, async () => {
      seeds += 1;
    });
    const second = await runtime.provision({ key: "acme", name: "Acme Ltd" }, async () => {
      seeds += 1;
    });

    expect(second).toEqual(first);
    expect(countCalls(storage, "create", acme)).toBe(1);
    expect(seeds).toBe(1);
  });

  it("leaves provisioning after a failed seed, then retries with the original createdAt", async () => {
    let nowMs = Date.parse("2026-02-01T00:00:00.000Z");
    const store = createMemoryTenantStore();
    const storage = createFakeTenantStorage();
    const runtime = createTenantRuntime({
      store,
      storage,
      now: () => nowMs,
      build: async (_handle, key) => ({ key }),
    });
    runtimes.push(runtime);

    await expect(
      runtime.provision({ key: "acme", name: "Acme" }, async () => {
        throw new Error("seed failed");
      }),
    ).rejects.toThrow("seed failed");

    const failed = await store.get(acme);
    expect(failed?.status).toBe("provisioning");
    expect(storage.openCount()).toBe(0);
    const createdAt = failed?.createdAt;
    expect(createdAt).toBe("2026-02-01T00:00:00.000Z");

    nowMs = Date.parse("2026-02-02T00:00:00.000Z");
    const retried = await runtime.provision({ key: "acme", name: "Acme" });
    expect(retried.status).toBe("active");
    expect(retried.createdAt).toBe(createdAt);
    expect(retried.updatedAt).toBe("2026-02-02T00:00:00.000Z");
  });

  it("reset drops, recreates, and reseeds the tenant", async () => {
    const store = createMemoryTenantStore();
    const storage = createFakeTenantStorage();
    const seeds: string[] = [];
    const runtime = createTenantRuntime({
      store,
      storage,
      build: async (_handle, key) => ({ key }),
    });
    runtimes.push(runtime);

    await runtime.provision({ key: "acme", name: "Acme" }, async (ctx) => {
      seeds.push(`first:${ctx.key}`);
    });
    const reset = await runtime.reset(acme, async (ctx) => {
      seeds.push(`reset:${ctx.key}`);
    });

    expect(reset.status).toBe("active");
    expect(countCalls(storage, "drop", acme)).toBe(1);
    expect(countCalls(storage, "create", acme)).toBe(2);
    expect(seeds).toEqual(["first:acme", "reset:acme"]);
    await expect(runtime.reset(parseTenantKey("missing"))).rejects.toBeInstanceOf(
      TenantNotFoundError,
    );
  });

  it("remove drops storage and deletes the record", async () => {
    const store = createMemoryTenantStore();
    const storage = createFakeTenantStorage();
    const runtime = createTenantRuntime({
      store,
      storage,
      build: async (_handle, key) => ({ key }),
    });
    runtimes.push(runtime);

    await runtime.provision({ key: "acme", name: "Acme" });
    await runtime.remove(acme);

    expect(countCalls(storage, "drop", acme)).toBe(1);
    expect(await store.get(acme)).toBeNull();
    expect(storage.openCount()).toBe(0);
    await expect(runtime.remove(acme)).rejects.toBeInstanceOf(TenantNotFoundError);
  });

  it("migrateAll respects concurrency and reports a failing tenant via AggregateError", async () => {
    const store = createMemoryTenantStore();
    const storage = createFakeTenantStorage();
    const runtime = createTenantRuntime({
      store,
      storage,
      build: async (_handle, key) => ({ key }),
    });
    runtimes.push(runtime);

    await runtime.provision({ key: "alpha", name: "Alpha" });
    await runtime.provision({ key: "bravo", name: "Bravo" });
    await runtime.provision({ key: "charlie", name: "Charlie" });
    await runtime.provision({ key: "delta", name: "Delta" });

    storage.delay("migrate", 30);
    const migrated = await runtime.migrateAll({ concurrency: 2 });
    expect(migrated.map((row) => row.key)).toEqual([
      alpha,
      bravo,
      charlie,
      delta,
    ]);
    expect(storage.maxConcurrent("migrate")).toBeLessThanOrEqual(2);
    expect(storage.maxConcurrent("migrate")).toBeGreaterThan(1);

    storage.fail({ op: "migrate", key: bravo, error: new Error("migrate bravo") });
    await expect(runtime.migrateAll({ concurrency: 2 })).rejects.toSatisfy(
      (error: unknown) => {
        expect(error).toBeInstanceOf(AggregateError);
        const aggregate = error as AggregateError;
        expect(aggregate.message).toContain("bravo");
        expect(aggregate.errors).toHaveLength(1);
        return true;
      },
    );
  });
});
