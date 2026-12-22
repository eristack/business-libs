import { describe, expect, it } from "vitest";
import {
  createMemoryTenantStore,
  parseTenantKey,
} from "../../../src/tenancy/core/index.js";
import {
  provisionTenantInputSchema,
  tenantKeySchema,
  tenantRecordSchema,
  tenantStatusSchema,
} from "../../../src/tenancy/zod/index.js";

function issueMessage(result: { success: boolean; error?: { issues: Array<{ message: string }> } }): string {
  return result.error?.issues.map((issue) => issue.message).join(" ") ?? "";
}

describe("tenancy zod", () => {
  it("accepts a valid tenant key", () => {
    expect(tenantKeySchema.parse("acme")).toBe("acme");
    expect(tenantKeySchema.parse("tenant-1")).toBe("tenant-1");
  });

  it.each([
    ["ACME", /lowercase/i],
    ["1acme", /start with a letter/i],
    ["acme--co", /consecutive hyphens/i],
    ["acme-", /end with a hyphen/i],
    ["a", /too short/i],
    [`a${"b".repeat(31)}`, /too long/i],
    [" admin", /whitespace/i],
    ["admin ", /whitespace/i],
    ["acme_co", /underscore/i],
    ["-acme", /start with a hyphen|start with a letter/i],
    ["admin", /reserved/i],
    ["www", /reserved/i],
    ["api", /reserved/i],
    ["app", /reserved/i],
  ])("rejects %s with a useful message", (raw, pattern) => {
    const result = tenantKeySchema.safeParse(raw);
    expect(result.success).toBe(false);
    expect(issueMessage(result)).toMatch(pattern);
  });

  it("accepts the four tenant statuses and rejects others", () => {
    expect(tenantStatusSchema.parse("provisioning")).toBe("provisioning");
    expect(tenantStatusSchema.parse("active")).toBe("active");
    expect(tenantStatusSchema.parse("suspended")).toBe("suspended");
    expect(tenantStatusSchema.parse("deleting")).toBe("deleting");
    expect(tenantStatusSchema.safeParse("archived").success).toBe(false);
  });

  it("round-trips a record from createMemoryTenantStore", async () => {
    const store = createMemoryTenantStore();
    const key = parseTenantKey("acme");
    await store.put({
      key,
      name: "Acme",
      status: "active",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-02T00:00:00.000Z",
      meta: { plan: "pro" },
    });
    const record = await store.get(key);
    expect(record).not.toBeNull();
    expect(tenantRecordSchema.parse(record)).toEqual(record);
  });

  it("validates provision input", () => {
    expect(
      provisionTenantInputSchema.parse({ key: "acme", name: "Acme" }),
    ).toEqual({ key: "acme", name: "Acme" });
    expect(
      provisionTenantInputSchema.safeParse({ key: "acme", name: "" }).success,
    ).toBe(false);
    expect(
      provisionTenantInputSchema.safeParse({
        key: "acme",
        name: "x".repeat(121),
      }).success,
    ).toBe(false);
  });
});
