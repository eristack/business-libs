import { describe, expect, it } from "vitest";
import { createBackseat } from "../src/core/create-backseat.js";
import { createMemoryBackseatStore } from "../src/testing/index.js";
import { createErpDemoSnapshot } from "../src/seeds/erp-demo.js";

function setup() {
  const inner = createMemoryBackseatStore();
  const api = createBackseat({
    store: inner,
    baseUrl: "/api",
    collections: { products: {}, partners: { idField: "partnerId" } },
    seed: createErpDemoSnapshot,
  });
  return { inner, api };
}

describe("backseat.subscribe", () => {
  it("emits insert/update/delete from handlers", async () => {
    const { api } = setup();
    const events: string[] = [];
    api.subscribe((e) => events.push(`${e.collection}:${e.type}:${e.id ?? ""}`));

    await api.handlers.products.create({ id: "p1", name: "A" });
    await api.handlers.products.patch("p1", { name: "B" });
    await api.handlers.products.delete("p1");

    expect(events).toEqual([
      "products:insert:p1",
      "products:update:p1",
      "products:delete:p1",
    ]);
  });

  it("emits from HTTP handle and fetch paths", async () => {
    const { api } = setup();
    const events: string[] = [];
    api.subscribe((e) => events.push(e.type));

    await api.handle({
      method: "POST",
      path: "/api/products",
      body: { id: "p2", name: "HTTP" },
    });
    await api.fetch("/api/products/p2", { method: "DELETE" });

    expect(events).toContain("insert");
    expect(events).toContain("delete");
  });

  it("emits from registerAction direct store writes", async () => {
    const { api } = setup();
    const events: string[] = [];
    api.subscribe((e) => events.push(`${e.collection}:${e.type}`));

    api.registerAction("seedOne", async ({ store }) => {
      await store.create("products", { id: "via-action", name: "X" });
      return true;
    });
    await api.invoke("seedOne", {});

    expect(events).toContain("products:insert");
  });

  it("emits reset and seed from engine lifecycle", async () => {
    const { api } = setup();
    const events: string[] = [];
    api.subscribe((e) => {
      if (e.type === "reset" || e.type === "seed") {
        events.push(`${e.collection}:${e.type}`);
      }
    });

    await api.handlers.products.create({ id: "p1", name: "A" });
    await api.reset();
    await api.seed({ lone: [{ id: "l1" }] });

    expect(events.some((e) => e.endsWith(":reset"))).toBe(true);
    expect(events).toContain("lone:seed");
  });

  it("emits from atomic transactions", async () => {
    const { api } = setup();
    const events: string[] = [];
    api.subscribe((e) => events.push(`${e.type}:${e.id}`));

    await api.store.atomic(async (tx) => {
      await tx.set("products", { id: "job-a", name: "A" });
      await tx.update("products", "job-a", { name: "B" });
    });

    expect(events).toEqual(["insert:job-a", "update:job-a"]);
  });

  it("unsubscribes cleanly", async () => {
    const { api } = setup();
    let count = 0;
    const off = api.subscribe(() => {
      count += 1;
    });
    await api.handlers.products.create({ id: "p1", name: "A" });
    off();
    await api.handlers.products.create({ id: "p2", name: "B" });
    expect(count).toBe(1);
  });
});