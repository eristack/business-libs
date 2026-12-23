import { describe, expect, it } from "vitest";
import {
  createMemoryLayerStore,
  createValuationEngine,
} from "../../src/valuations/index.js";
import { createMemoryLedgerStore } from "../../src/hash-chained-ledger/testing/index.js";

function engine() {
  return createValuationEngine({
    method: "fifo",
    ledger: { store: createMemoryLedgerStore() },
    layers: createMemoryLayerStore(),
  });
}

const key = { productId: "SKU-1", currency: "USD" };

describe("receive layerId", () => {
  it("accepts an opaque slug and reads it back", async () => {
    const api = engine();
    await api.receive({
      key,
      qty: "1",
      unitCost: "2",
      entryTypeId: "gr-1",
      layerId: "layer-job",
    });
    expect((await api.layers(key))[0]?.id).toBe("layer-job");
  });

  it("generates an id when none is supplied", async () => {
    const api = engine();
    await api.receive({
      key: { productId: "SKU-2", currency: "USD" },
      qty: "1",
      unitCost: "2",
      entryTypeId: "gr-2",
    });
    const id = (await api.layers({ productId: "SKU-2", currency: "USD" }))[0]?.id;
    expect(id?.length).toBeGreaterThan(0);
    expect(id!.length).toBeLessThanOrEqual(64);
    expect(id).toBe(id!.trim());
  });

  it.each([
    ["", "empty"],
    ["   ", "whitespace"],
    [" layer-job", "leading space"],
    ["layer-job ", "trailing space"],
    ["x".repeat(65), "longer than 64"],
  ])("rejects %s id (%s) with VALUATION_LAYER_ID_INVALID", async (layerId) => {
    const api = engine();
    await expect(
      api.receive({
        key,
        qty: "1",
        unitCost: "2",
        entryTypeId: "gr-3",
        layerId,
      }),
    ).rejects.toMatchObject({ code: "VALUATION_LAYER_ID_INVALID" });
  });

  it("accepts a 64-character id", async () => {
    const api = engine();
    const layerId = "a".repeat(64);
    await api.receive({
      key: { productId: "SKU-3", currency: "USD" },
      qty: "1",
      unitCost: "2",
      entryTypeId: "gr-4",
      layerId,
    });
    expect(
      (await api.layers({ productId: "SKU-3", currency: "USD" }))[0]?.id,
    ).toBe(layerId);
  });
});
