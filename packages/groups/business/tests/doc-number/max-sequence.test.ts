import { describe, expect, it } from "vitest";
import {
  maxSequenceByPeriod,
  parseDocumentNumber,
} from "../../src/doc-number/index.js";

describe("maxSequenceByPeriod", () => {
  it("keeps a separate max per monthly period", () => {
    const maxByPeriod = maxSequenceByPeriod(
      "INV-{YYYY}{MM}-{SEQ:5}",
      "monthly",
      [
        { docNumber: "INV-202607-00009" },
        { docNumber: "INV-202608-00002" },
        { docNumber: "INV-202608-00004" },
        { docNumber: "not-a-number" },
        { docNumber: "" },
        {},
      ],
      parseDocumentNumber,
    );

    expect(maxByPeriod.get("2026-07")).toBe(9);
    expect(maxByPeriod.get("2026-08")).toBe(4);
    expect(maxByPeriod.size).toBe(2);
  });

  it("uses * for never-reset series", () => {
    const maxByPeriod = maxSequenceByPeriod(
      "PO-{SEQ:4}",
      "never",
      [{ docNumber: "PO-0003" }, { docNumber: "PO-0011" }],
    );
    expect(maxByPeriod.get("*")).toBe(11);
  });
});
