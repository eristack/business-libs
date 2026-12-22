import { afterEach, describe, expect, it } from "vitest";

import {
  createMemoryTenantStore,
  createTenantRuntime,
  parseTenantKey,
} from "../../src/tenancy/index.js";
import { createFakeTenantStorage } from "./helpers.js";

const acme = parseTenantKey("acme");
const beta = parseTenantKey("beta");

describe("tenant runtime isolation", () => {
  const runtimes: Array<{ closeAll(): Promise<void> }> = [];

  afterEach(async () => {
    await Promise.all(runtimes.splice(0).map((runtime) => runtime.closeAll()));
  });

  it("gives two tenants different handles and ctx state", async () => {
    const store = createMemoryTenantStore();
    const storage = createFakeTenantStorage();
    const runtime = createTenantRuntime({
      store,
      storage,
      build: async (handle, key) => ({
        key,
        handleId: handle.id,
        bag: handle.state,
      }),
    });
    runtimes.push(runtime);

    await runtime.provision({ key: "acme", name: "Acme" });
    await runtime.provision({ key: "beta", name: "Beta" });

    const acmeCtx = await runtime.get(acme);
    const betaCtx = await runtime.get(beta);

    expect(acmeCtx.handleId).not.toBe(betaCtx.handleId);
    expect(acmeCtx.bag).not.toBe(betaCtx.bag);

    acmeCtx.bag.owner = "acme";
    betaCtx.bag.owner = "beta";

    expect((await runtime.get(acme)).bag.owner).toBe("acme");
    expect((await runtime.get(beta)).bag.owner).toBe("beta");
  });
});
