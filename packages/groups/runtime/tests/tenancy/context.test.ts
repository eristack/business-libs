import { describe, expect, it } from "vitest";

import {
  currentTenant,
  parseTenantKey,
  requireTenant,
  runWithTenant,
  TenantMissingError,
} from "../../src/tenancy/index.js";

const acme = parseTenantKey("acme");
const beta = parseTenantKey("beta");

describe("tenant context", () => {
  it("keeps the tenant across await, setTimeout, and Promise.all", async () => {
    await runWithTenant(acme, async () => {
      expect(currentTenant()).toBe(acme);
      await Promise.resolve();
      expect(requireTenant()).toBe(acme);
      await new Promise<void>((resolve) => {
        setTimeout(resolve, 5);
      });
      expect(currentTenant()).toBe(acme);
      const seen = await Promise.all([
        Promise.resolve().then(() => currentTenant()),
        Promise.resolve().then(() => requireTenant()),
      ]);
      expect(seen).toEqual([acme, acme]);
    });
    expect(currentTenant()).toBeNull();
  });

  it("lets a nested runWithTenant shadow and then restore the outer tenant", async () => {
    await runWithTenant(acme, async () => {
      expect(currentTenant()).toBe(acme);
      await runWithTenant(beta, async () => {
        expect(currentTenant()).toBe(beta);
        await Promise.resolve();
        expect(requireTenant()).toBe(beta);
      });
      expect(currentTenant()).toBe(acme);
    });
  });

  it("throws TenantMissingError from requireTenant outside a run", () => {
    expect(currentTenant()).toBeNull();
    expect(() => requireTenant()).toThrow(TenantMissingError);
    try {
      requireTenant();
    } catch (error) {
      expect(error).toBeInstanceOf(TenantMissingError);
      expect((error as TenantMissingError).code).toBe("TENANT_MISSING");
      expect((error as TenantMissingError).status).toBe(400);
    }
  });
});
