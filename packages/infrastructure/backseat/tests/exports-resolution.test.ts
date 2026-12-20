import { describe, expect, it } from "vitest";

/**
 * Consumer-style resolution: imports must work through package.json "exports"
 * (same check Vite/npm use).
 */
describe("@eristack/backseat package exports", () => {
  it("resolves root (createBackseat)", async () => {
    const mod = await import("@eristack/backseat");
    expect(mod.createBackseat).toBeTypeOf("function");
    expect(mod.BACKSEAT_PACKAGE).toBe("@eristack/backseat");
  });

  it("resolves ./store", async () => {
    const mod = await import("@eristack/backseat/store");
    expect(mod.createIndexedDbBackseatStore).toBeTypeOf("function");
  });

  it("resolves ./testing", async () => {
    const mod = await import("@eristack/backseat/testing");
    expect(mod.createMemoryBackseatStore).toBeTypeOf("function");
  });

  it("resolves ./react", async () => {
    const mod = await import("@eristack/backseat/react");
    expect(mod.BackseatProvider).toBeDefined();
  });

  it("resolves ./db", async () => {
    const mod = await import("@eristack/backseat/db");
    expect(mod.createBackseatDb).toBeTypeOf("function");
    expect(mod.backseatCollectionOptions).toBeTypeOf("function");
  });

  it("resolves ./db/react", async () => {
    const mod = await import("@eristack/backseat/db/react");
    expect(mod.useLiveQuery).toBeTypeOf("function");
    expect(mod.BackseatDbProvider).toBeDefined();
  });

  it("resolves ./devtools-plugin", async () => {
    const mod = await import("@eristack/backseat/devtools-plugin");
    expect(mod.backseatDevtoolsPlugin).toBeTypeOf("function");
  });

  it("resolves ./seeds", async () => {
    const mod = await import("@eristack/backseat/seeds");
    expect(mod.createErpDemoSnapshot).toBeTypeOf("function");
  });

  it("resolves ./workshop", async () => {
    const mod = await import("@eristack/backseat/workshop");
    expect(mod.bootWorkshopServer).toBeTypeOf("function");
  });
});