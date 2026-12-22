import { afterEach, describe, expect, it } from "vitest";

import {
  createMemoryTenantStore,
  createTenantRuntime,
  fromSignedHeader,
  parseTenantKey,
  signTenantHeaders,
  TenantBusyError,
} from "../../src/tenancy/index.js";
import { createFakeTenantStorage } from "./helpers.js";

const alpha = parseTenantKey("alpha");
const bravo = parseTenantKey("bravo");

describe("tenant runtime hardening", () => {
  const open: Array<{ closeAll(): Promise<void> }> = [];
  afterEach(async () => {
    await Promise.allSettled(open.splice(0).map((r) => r.closeAll()));
  });

  function make(maxActive = 20, now?: () => number) {
    const store = createMemoryTenantStore();
    const storage = createFakeTenantStorage();
    const runtime = createTenantRuntime({
      store,
      storage,
      maxActive,
      idleMs: 1000,
      now,
      build: async (handle, key) => ({ id: handle.id, key }),
    });
    open.push(runtime);
    return { store, storage, runtime };
  }

  it("a failing close during an idle sweep does not break an unrelated get", async () => {
    let t = 0;
    const { storage, runtime } = make(20, () => t);
    await runtime.provision({ key: "alpha", name: "A" });
    await runtime.provision({ key: "bravo", name: "B" });
    t = 5000;
    storage.fail({ op: "close", key: alpha });
    await expect(runtime.get(bravo)).resolves.toMatchObject({ key: "bravo" });
  });

  it("a failing LRU close does not fail the get that triggered it or close the new handle", async () => {
    const { storage, runtime } = make(1);
    await runtime.provision({ key: "alpha", name: "A" });
    await runtime.provision({ key: "bravo", name: "B" });
    await runtime.closeAll();
    await runtime.get(alpha);
    storage.fail({ op: "close", key: alpha });
    const ctx = await runtime.get(bravo);
    const second = await runtime.get(bravo);
    expect(second).toBe(ctx);
  });

  it("closeAll closes every handle even when one close fails, then reports it", async () => {
    const { storage, runtime } = make();
    await runtime.provision({ key: "alpha", name: "A" });
    await runtime.provision({ key: "bravo", name: "B" });
    storage.fail({ op: "close", key: alpha });
    await expect(runtime.closeAll()).rejects.toBeInstanceOf(AggregateError);
    // only the handle whose close threw is left; bravo was still closed
    expect(storage.openCount()).toBe(1);
  });

  it("refuses to provision a tenant that is being deleted", async () => {
    const { store, runtime } = make();
    await runtime.provision({ key: "alpha", name: "A" });
    const record = await store.get(alpha);
    await store.put({ ...record!, status: "deleting" });
    await expect(runtime.provision({ key: "alpha", name: "A" })).rejects.toBeInstanceOf(
      TenantBusyError,
    );
  });

  it("rejects an empty signing secret", () => {
    expect(() => fromSignedHeader({ secret: "" })).toThrow(/secret/);
    expect(() => signTenantHeaders({ secret: "", tenant: alpha })).toThrow(/secret/);
  });
});
