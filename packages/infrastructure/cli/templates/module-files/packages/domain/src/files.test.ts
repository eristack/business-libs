import { describe, expect, it } from "vitest";
import {
  documentExportRows,
  documentExportTotal,
  documentPdfHtml,
} from "./files.js";

describe("files", () => {
  it("keeps export totals as money strings", () => {
    const total = documentExportTotal(
      [
        { currency: "USD", total: "39.98" },
        { currency: "IDR", total: "15000.50" },
      ],
      "USD",
    );
    expect(typeof total).toBe("string");
    expect(total).toBe("39.98");
  });

  it("builds CSV rows with string money totals", () => {
    const rows = documentExportRows([
      { currency: "USD", number: "DOC-2026-0001", status: "draft", total: "39.98" },
    ]);
    expect(rows[0]).toEqual(["DOC-2026-0001", "draft", "USD", "39.98"]);
  });

  it("renders PDF HTML with string amounts", () => {
    const html = documentPdfHtml({
      currency: "USD",
      customerId: "cust-1",
      lines: [{ quantity: "2", total: "39.98", unitPrice: "19.99" }],
      number: "DOC-2026-0001",
      status: "draft",
      total: "39.98",
    });
    expect(html).toContain("19.99");
    expect(html).toContain("39.98");
  });
});
