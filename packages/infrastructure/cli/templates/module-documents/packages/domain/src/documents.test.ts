import { describe, expect, it } from "vitest";
import { calculateDocumentLine } from "./documents.js";

describe("documents", () => {
  it("keeps a 19.99 unit price as a string through calculateLine", () => {
    const line = calculateDocumentLine({
      currency: "USD",
      quantity: "1",
      unitPrice: "19.99",
    });
    expect(typeof line.unitPrice).toBe("string");
    expect(typeof line.quantity).toBe("string");
    expect(typeof line.total).toBe("string");
    expect(line.unitPrice).toBe("19.99");
    expect(line.quantity).toBe("1");
  });
});
