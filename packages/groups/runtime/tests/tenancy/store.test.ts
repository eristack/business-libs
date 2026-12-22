import { describe, expect, it } from "vitest";

import {
  createMemoryTenantStore,
  parseTenantKey,
} from "../../src/tenancy/index.js";

describe("createMemoryTenantStore", () => {
  it("returns copies, lists by key, and removes records", async () => {
    const store = createMemoryTenantStore();
    const beta = parseTenantKey("beta");
    const acme = parseTenantKey("acme");
    await store.put({
      key: beta,
      name: "Beta",
      status: "active",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
      meta: { plan: "pro" },
    });
    await store.put({
      key: acme,
      name: "Acme",
      status: "active",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
      meta: { plan: "free" },
    });

    const listed = await store.list();
    expect(listed.map((row) => row.key)).toEqual([acme, beta]);

    const got = await store.get(acme);
    expect(got).not.toBeNull();
    if (!got) throw new Error("missing acme");
    got.name = "Mutated";
    got.meta.plan = "hacked";
    expect((await store.get(acme))?.name).toBe("Acme");
    expect((await store.get(acme))?.meta.plan).toBe("free");

    await store.remove(acme);
    expect(await store.get(acme)).toBeNull();
  });
});
