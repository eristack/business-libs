import { describe, expect, it } from "vitest";
import {
  COSTING_METHODS,
  EXPECTED_MATRIX_ISSUE_COST,
  MATRIX_ISSUE_QTY,
  MATRIX_RECEIPTS,
  issueCostForMethod,
  qtyInBaseUnit,
} from "./inventory.js";

describe("inventory costing", () => {
  it("converts receipt qty strings into the item base unit", () => {
    expect(qtyInBaseUnit("1000", "g", "kg")).toBe("1");
    expect(typeof qtyInBaseUnit("2", "pcs", "pcs")).toBe("string");
  });

  it.each(COSTING_METHODS)(
    "issues %s at the expected string cost on the shared receipt set",
    (method) => {
      const totalCost = issueCostForMethod(method, MATRIX_RECEIPTS, MATRIX_ISSUE_QTY);
      expect(typeof totalCost).toBe("string");
      expect(totalCost).toBe(EXPECTED_MATRIX_ISSUE_COST[method]);
    },
  );
});
