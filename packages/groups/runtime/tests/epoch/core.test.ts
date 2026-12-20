import { describe, expect, it } from "vitest";
import { compareEpochs, createEpoch } from "../../src/epoch/index.js";
import { createMemoryEpochStore } from "../../src/epoch/testing/index.js";
import { StaleEpochError } from "../../src/epoch/core/errors.js";

describe("compareEpochs", () => {
  it("returns use-cache when equal", () => {
    expect(compareEpochs(3, 3)).toBe("use-cache");
  });

  it("returns refetch when different", () => {
    expect(compareEpochs(2, 5)).toBe("refetch");
  });
});

describe("createEpoch", () => {
  it("bumps and resolves cache policy", async () => {
    const epoch = createEpoch({ store: createMemoryEpochStore() });
    expect(await epoch.current("orders")).toBe(0);

    const next = await epoch.bump("orders");
    expect(next).toBe(1);

    const stale = await epoch.resolveCachePolicy("orders", 0);
    expect(stale.policy).toBe("refetch");
    expect(stale.current).toBe(1);

    const fresh = await epoch.resolveCachePolicy("orders", 1);
    expect(fresh.policy).toBe("use-cache");
  });

  it("throws StaleEpochError on optimistic bump mismatch", async () => {
    const epoch = createEpoch({ store: createMemoryEpochStore() });
    await epoch.bump("products");
    await expect(epoch.bump("products", { expected: 0 })).rejects.toBeInstanceOf(
      StaleEpochError,
    );
  });

  it("assertFresh throws when client epoch is stale", async () => {
    const epoch = createEpoch({ store: createMemoryEpochStore() });
    await epoch.bump("inventory");
    await expect(epoch.assertFresh("inventory", 0)).rejects.toBeInstanceOf(
      StaleEpochError,
    );
  });

  it("bumpMany bumps all scopes", async () => {
    const epoch = createEpoch({ store: createMemoryEpochStore() });
    await epoch.bumpMany(["jobs", "cost-sheets", "dashboard"]);
    expect(await epoch.current("jobs")).toBe(1);
    expect(await epoch.current("cost-sheets")).toBe(1);
    expect(await epoch.current("dashboard")).toBe(1);
  });

  it("bumpMany with empty array is a no-op", async () => {
    const epoch = createEpoch({ store: createMemoryEpochStore() });
    await epoch.bumpMany([]);
    expect(await epoch.current("orders")).toBe(0);
  });
});

describe("package entrypoints (source)", () => {
  it("loads backseat from src (dist export map checked by pnpm check)", async () => {
    const mod = await import("../../../../infrastructure/backseat/src/modules/epoch/index.js");
    expect(mod.registerEpochBackseat).toBeTypeOf("function");
    expect(mod.createBackseatEpochStores).toBeTypeOf("function");
  });
});
