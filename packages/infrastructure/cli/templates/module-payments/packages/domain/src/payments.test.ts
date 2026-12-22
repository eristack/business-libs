import { describe, expect, it } from "vitest";
import {
  OverSettlementError,
  assertSettlementFits,
  documentPaymentSnapshot,
  outstandingByCurrency,
  paymentStatusFromOutstanding,
  totalsByCurrency,
} from "./payments.js";

const lines = [
  { currency: "USD", total: "39.98" },
  { currency: "IDR", total: "15000.50" },
];

describe("payments", () => {
  it("computes two-currency outstanding with Money strings", () => {
    const totals = totalsByCurrency(lines);
    expect(totals.map((row) => row.currency)).toEqual(["IDR", "USD"]);
    expect(typeof totals[0]?.amount).toBe("string");
    expect(typeof totals[1]?.amount).toBe("string");
    const outstanding = outstandingByCurrency(totals, [
      { currency: "USD", amount: "10.00" },
    ]);
    const usd = outstanding.find((row) => row.currency === "USD");
    const idr = outstanding.find((row) => row.currency === "IDR");
    expect(usd?.amount).toBe("29.98");
    expect(idr?.amount).toMatch(/^15000\.50?$/);
    expect(paymentStatusFromOutstanding(totals, outstanding)).toBe("partial");
  });

  it("marks unpaid then paid from outstanding", () => {
    const unpaid = documentPaymentSnapshot({ lines, settlements: [] });
    expect(unpaid.paymentStatus).toBe("unpaid");
    const paid = documentPaymentSnapshot({
      lines,
      settlements: [
        { currency: "USD", amount: "39.98" },
        { currency: "IDR", amount: "15000.50" },
      ],
    });
    expect(paid.paymentStatus).toBe("paid");
    expect(paid.outstanding.every((row) => row.amount === "0" || row.amount === "0.00" || row.amount === "0.0")).toBe(
      true,
    );
  });

  it("rejects over-settlement", () => {
    const snapshot = documentPaymentSnapshot({ lines, settlements: [] });
    expect(() =>
      assertSettlementFits(snapshot.outstanding, {
        currency: "USD",
        amount: "40.00",
      }),
    ).toThrow(OverSettlementError);
  });
});
