import { describe, expect, it } from "vitest";
import { createQups } from "../../src/qups/index.js";
import {
  createMemoryPricingLineStore,
  createMemoryPricingProfileStore,
} from "../../src/qups/testing/index.js";

function qups() {
  return createQups({
    profiles: createMemoryPricingProfileStore(),
    lines: createMemoryPricingLineStore(),
  });
}

describe("registerProfile id", () => {
  it("accepts an opaque slug and reads it back", async () => {
    const api = qups();
    const profile = await api.registerProfile({
      id: "profile-job",
      entityKey: "invoice_line",
      defaultCurrencyCode: "USD",
    });
    expect(profile.id).toBe("profile-job");
    expect((await api.getProfileById("profile-job"))?.id).toBe("profile-job");
  });

  it("generates an id when none is supplied", async () => {
    const api = qups();
    const profile = await api.registerProfile({
      entityKey: "invoice_line_gen",
      defaultCurrencyCode: "USD",
    });
    expect(profile.id.length).toBeGreaterThan(0);
    expect(profile.id.length).toBeLessThanOrEqual(64);
    expect(profile.id).toBe(profile.id.trim());
  });

  it.each([
    ["", "empty"],
    ["   ", "whitespace"],
    [" profile-job", "leading space"],
    ["profile-job ", "trailing space"],
    ["x".repeat(65), "longer than 64"],
  ])("rejects %s id (%s) with PRICING_PROFILE_ID_INVALID", async (id) => {
    const api = qups();
    await expect(
      api.registerProfile({
        id,
        entityKey: "invoice_line",
        defaultCurrencyCode: "USD",
      }),
    ).rejects.toMatchObject({ code: "PRICING_PROFILE_ID_INVALID" });
  });

  it("accepts a 64-character id", async () => {
    const api = qups();
    const id = "a".repeat(64);
    const profile = await api.registerProfile({
      id,
      entityKey: "invoice_line_64",
      defaultCurrencyCode: "USD",
    });
    expect(profile.id).toBe(id);
  });
});
