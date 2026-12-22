import { describe, expect, it } from "vitest";
import {
  invoicePostingPairs,
  totalsByCurrency,
} from "./accounting.js";

describe("accounting", () => {
  it("sums two-currency invoice lines as strings", () => {
    const totals = totalsByCurrency([
      { currency: "USD", total: "39.98" },
      { currency: "IDR", total: "15000.50" },
    ]);
    expect(totals.map((row) => row.currency)).toEqual(["IDR", "USD"]);
    expect(typeof totals[0]?.amount).toBe("string");
    expect(typeof totals[1]?.amount).toBe("string");
    expect(totals[0]?.amount).toMatch(/^15000\.50?$/);
    expect(totals[1]?.amount).toBe("39.98");
  });

  it("builds a balanced two-leg pair per currency", () => {
    const pairs = invoicePostingPairs({
      documentId: "doc-1",
      postingDate: "2026-12-22",
      totals: [
        { currency: "USD", amount: "39.98" },
        { currency: "IDR", amount: "15000.5" },
      ],
    });
    expect(pairs).toHaveLength(2);
    expect(pairs[0]?.debit.inAmount).toBe("39.98");
    expect(pairs[0]?.credit.outAmount).toBe("39.98");
    expect(pairs[1]?.debit.inAmount).toBe("15000.5");
    expect(pairs[1]?.credit.outAmount).toBe("15000.5");
  });
});
