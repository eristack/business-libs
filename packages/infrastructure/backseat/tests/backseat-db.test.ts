import { describe, expect, it } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import { createCollection, createLiveQueryCollection, eq } from "@tanstack/db";
import {
  backseatCollectionOptions,
  createBackseatDb,
  queryBackseatCollectionOptions,
} from "../src/db/index.js";
import { backseatDevtoolsPlugin } from "../src/devtools-plugin/index.js";
import { createBackseat } from "../src/core/create-backseat.js";
import { createMemoryBackseatStore } from "../src/testing/index.js";

function setupApi() {
  const api = createBackseat({
    store: createMemoryBackseatStore(),
    baseUrl: "/api",
    collections: {
      products: {},
    },
  });
  return api;
}

async function waitForReady(collection: { status: string; preload: () => Promise<void> }) {
  await collection.preload();
  expect(collection.status).toBe("ready");
}

describe("@eristack/backseat/db", () => {
  it("loads collection via sync and reaches ready", async () => {
    const api = setupApi();
    await api.handlers.products.create({ id: "p1", name: "Desk", active: true });

    const db = createBackseatDb(api, {
      products: backseatCollectionOptions({ backseat: api, collection: "products" }),
    });
    await waitForReady(db.collections.products);
    expect(db.collections.products.get("p1")?.name).toBe("Desk");
    db.cleanup();
  });

  it("respects custom getKey while documents keep `id` in the store", async () => {
    const api = setupApi();
    await api.handlers.products.create({
      id: "p1",
      code: "SKU-1",
      name: "One",
      active: true,
    });

    const db = createBackseatDb(api, {
      products: backseatCollectionOptions({
        backseat: api,
        collection: "products",
        getKey: (row) => (row as { code: string }).code,
      }),
    });
    await waitForReady(db.collections.products);
    expect(db.collections.products.get("SKU-1")?.name).toBe("One");
    db.cleanup();
  });

  it("round-trips optimistic insert before handler resolves and rolls back on error", async () => {
    const api = setupApi();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = () => resolve();
    });
    const baseCreate = api.handlers.products.create.bind(api.handlers.products);
    api.handlers.products.create = async (body) => {
      await gate;
      return baseCreate(body);
    };

    const products = createCollection(
      backseatCollectionOptions({ backseat: api, collection: "products" }),
    );
    await waitForReady(products);

    const tx = products.insert({ id: "opt-1", name: "Optimistic", active: true });
    expect(products.get("opt-1")?.name).toBe("Optimistic");

    release();
    await tx.when("settled");
    expect(products.get("opt-1")?.name).toBe("Optimistic");

    api.handlers.products.create = async () => {
      throw new Error("create failed");
    };
    await expect(
      products.insert({ id: "bad", name: "Nope", active: false }).when("settled"),
    ).rejects.toThrow("create failed");
    expect(products.has("bad")).toBe(false);

    products.cleanup();
  });

  it("resyncs on external store changes", async () => {
    const api = setupApi();
    const products = createCollection(
      backseatCollectionOptions({ backseat: api, collection: "products" }),
    );
    await waitForReady(products);
    expect(products.size).toBe(0);

    await api.store.create("products", { id: "ext", name: "External", active: true });
    await new Promise((r) => setTimeout(r, 0));
    expect(products.get("ext")?.name).toBe("External");
    products.cleanup();
  });

  it("updates live query results when source rows change", async () => {
    const api = setupApi();
    const products = createCollection(
      backseatCollectionOptions({ backseat: api, collection: "products" }),
    );
    await waitForReady(products);

    const activeProducts = createLiveQueryCollection((q) =>
      q
        .from({ product: products })
        .where(({ product }) => eq(product.active, true))
        .select(({ product }) => ({
          id: product.id,
          name: product.name,
        })),
    );
    await activeProducts.preload();

    await products
      .insert({ id: "live-1", name: "Live", active: true })
      .when("settled");
    await activeProducts.preload();
    const rows = [...activeProducts.values()];
    expect(rows.some((r) => r.id === "live-1")).toBe(true);

    products.cleanup();
    activeProducts.cleanup();
  });

  it("query-backed collections use QueryClient and engine invalidation", async () => {
    const api = setupApi();
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const unsub: Array<() => void> = [];

    const db = createBackseatDb(api, {
      products: queryBackseatCollectionOptions({
        backseat: api,
        collection: "products",
        queryClient,
        onEngineSubscribe: (u) => unsub.push(u),
      }),
    });
    await waitForReady(db.collections.products);

    await api.handlers.products.create({ id: "q1", name: "Query", active: true });
    await queryClient.invalidateQueries({ queryKey: ["backseat", "products", "list"] });
    await db.collections.products.preload();
    expect(db.collections.products.get("q1")?.name).toBe("Query");

    db.cleanup();
    unsub.forEach((u) => u());
    queryClient.clear();
  });

  it("exports a TanStack devtools plugin descriptor", () => {
    const api = setupApi();
    const plugin = backseatDevtoolsPlugin(api);
    expect(plugin.id).toBe("eristack-backseat");
    expect(plugin.name).toBe("Backseat");
    expect(plugin.render).toBeDefined();
  });

  it("persists every mutation of a multi-row transaction", async () => {
    const api = setupApi();
    const db = createBackseatDb(api, {
      products: backseatCollectionOptions({ backseat: api, collection: "products" }),
    });
    await waitForReady(db.collections.products);
    const tx = db.collections.products.insert([
      { id: "a", name: "A", active: true },
      { id: "b", name: "B", active: true },
      { id: "c", name: "C", active: false },
    ]);
    await tx.when("settled");
    const rows = await api.handlers.products.list();
    expect(rows.map((r) => r.id).sort()).toEqual(["a", "b", "c"]);
    db.cleanup();
  });
});