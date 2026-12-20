import { describe, expect, it } from "vitest";
import { createHashChainedLedger } from "../../src/hash-chained-ledger/core/create-ledger.js";
import { createMemoryLedgerStore } from "../../src/hash-chained-ledger/core/memory-store.js";
import { exportChainAuditJson } from "../../src/hash-chained-ledger/core/export-audit.js";

describe("exportChainAuditJson", () => {
  it("exports entries and verify flag", async () => {
    const ledger = createHashChainedLedger({ store: createMemoryLedgerStore() });
    await ledger.append({
      chainId: "loc:a",
      openingBalance: "0",
      inAmount: "5",
      entryType: "receipt",
      entryTypeId: "r1",
    });

    const exported = await exportChainAuditJson(ledger, "loc:a");
    expect(exported.entryCount).toBe(1);
    expect(exported.verifyOk).toBe(true);
    expect(exported.entries[0]?.closingBalance).toBe("5");
  });
});
