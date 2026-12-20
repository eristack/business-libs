import { describe, expect, it } from "vitest";

describe("@eristack/runtime/store re-exports", () => {
  it("resolves ./store/adapters through package exports", async () => {
    const mod = await import("@eristack/runtime/store/adapters");
    expect(mod.registerRestLikeRoutes).toBeTypeOf("function");
  });
});