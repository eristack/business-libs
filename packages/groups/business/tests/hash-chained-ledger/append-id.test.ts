import { describe, expect, it } from "vitest";
import {
  createHashChainedLedger,
  createMemoryLedgerStore,
} from "../../src/hash-chained-ledger/index.js";

function ledger() {
  return createHashChainedLedger({ store: createMemoryLedgerStore() });
}

describe("ledger append id", () => {
  it("accepts an opaque slug and reads it back", async () => {
    const api = ledger();
    const entry = await api.append({
      id: "entry-job",
      chainId: "sku:1",
      openingBalance: "0",
      inAmount: "1",
      entryType: "receipt",
      entryTypeId: "gr-1",
    });
    expect(entry.id).toBe("entry-job");
    expect((await api.tip("sku:1"))?.id).toBe("entry-job");
  });

  it("generates an id when none is supplied", async () => {
    const api = ledger();
    const entry = await api.append({
      chainId: "sku:2",
      openingBalance: "0",
      inAmount: "1",
      entryType: "receipt",
      entryTypeId: "gr-2",
    });
    expect(entry.id.length).toBeGreaterThan(0);
    expect(entry.id.length).toBeLessThanOrEqual(64);
    expect(entry.id).toBe(entry.id.trim());
  });

  it.each([
    ["", "empty"],
    ["   ", "whitespace"],
    [" entry-job", "leading space"],
    ["entry-job ", "trailing space"],
    ["x".repeat(65), "longer than 64"],
  ])("rejects %s id (%s) with LEDGER_ENTRY_ID_INVALID", async (id) => {
    const api = ledger();
    await expect(
      api.append({
        id,
        chainId: "sku:3",
        openingBalance: "0",
        inAmount: "1",
        entryType: "receipt",
        entryTypeId: "gr-3",
      }),
    ).rejects.toMatchObject({ code: "LEDGER_ENTRY_ID_INVALID" });
  });

  it("accepts a 64-character id", async () => {
    const api = ledger();
    const id = "a".repeat(64);
    const entry = await api.append({
      id,
      chainId: "sku:4",
      openingBalance: "0",
      inAmount: "1",
      entryType: "receipt",
      entryTypeId: "gr-4",
    });
    expect(entry.id).toBe(id);
  });
});
