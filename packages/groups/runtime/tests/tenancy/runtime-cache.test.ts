import { afterEach, describe, expect, it } from "vitest";

import {
  createMemoryTenantStore,
  createTenantRuntime,
  parseTenantKey,
} from "../../src/tenancy/index.js";
import { countCalls, createFakeTenantStorage } from "./helpers.js";

const alpha = parseTenantKey("alpha");
const bravo = parseTenantKey("bravo");
const charlie = parseTenantKey("charlie");

describe("tenant runtime LRU and idle eviction", () => {
  const runtimes: Array<{ closeAll(): Promise<void> }> = [];

  afterEach(async () => {
    await Promise.all(runtimes.splice(0).map((runtime) => runtime.closeAll()));
  });

  async function provisionAll(
    runtime: ReturnType<typeof createTenantRuntime<{ id: number; key: string }, { key: string }>>,
  ) {
    await runtime.provision({ key: "alpha", name: "Alpha" });
    await runtime.provision({ key: "bravo", name: "Bravo" });
    await runtime.provision({ key: "charlie", name: "Charlie" });
  }

  it("closes the least-recently-used handle when maxActive is exceeded", async () => {
    const store = createMemoryTenantStore();
    const storage = createFakeTenantStorage();
    const runtime = createTenantRuntime({
      store,
      storage,
      maxActive: 2,
      build: async (handle, key) => ({ id: handle.id, key }),
    });
    runtimes.push(runtime);
    await provisionAll(runtime);
    await runtime.closeAll();
    expect(storage.openCount()).toBe(0);
    const closesBefore = storage.calls.filter((call) => call.op === "close").length;

    await runtime.get(alpha);
    await runtime.get(bravo);
    await runtime.get(alpha);
    await runtime.get(charlie);

    const closedKeys = storage.calls
      .filter((call) => call.op === "close")
      .slice(closesBefore)
      .map((call) => call.key);
    expect(closedKeys).toEqual([bravo]);
    expect(storage.openCount()).toBe(2);
  });

  it("closes idle entries on a later get using the injected clock", async () => {
    let nowMs = 0;
    const store = createMemoryTenantStore();
    const storage = createFakeTenantStorage();
    const runtime = createTenantRuntime({
      store,
      storage,
      idleMs: 1_000,
      now: () => nowMs,
      build: async (handle, key) => ({ id: handle.id, key }),
    });
    runtimes.push(runtime);
    await runtime.provision({ key: "alpha", name: "Alpha" });
    await runtime.provision({ key: "bravo", name: "Bravo" });
    expect(storage.openCount()).toBe(2);

    nowMs = 500;
    await runtime.get(alpha);
    nowMs = 1_400;
    await runtime.get(alpha);

    expect(countCalls(storage, "close", bravo)).toBe(1);
    expect(storage.openCount()).toBe(1);
  });

  it("closeAll leaves zero open handles and the runtime can be used again", async () => {
    const store = createMemoryTenantStore();
    const storage = createFakeTenantStorage();
    const runtime = createTenantRuntime({
      store,
      storage,
      build: async (handle, key) => ({ id: handle.id, key }),
    });
    runtimes.push(runtime);
    await runtime.provision({ key: "alpha", name: "Alpha" });
    await runtime.provision({ key: "bravo", name: "Bravo" });
    expect(storage.openCount()).toBe(2);

    await runtime.closeAll();
    expect(storage.openCount()).toBe(0);

    const ctx = await runtime.get(alpha);
    expect(ctx.key).toBe(alpha);
    expect(storage.openCount()).toBe(1);
  });
});
