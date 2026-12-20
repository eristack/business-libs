import { describe, expect, it } from "vitest";
import { planScrollToActiveRow } from "../../src/spreadsheet-operator/react/virtual-scroll.js";

describe("planScrollToActiveRow", () => {
  it("returns null when active row is already visible", () => {
    expect(
      planScrollToActiveRow({
        activeRow: 5,
        rowCount: 100,
        rangeStartIndex: 3,
        rangeEndIndex: 8,
      }),
    ).toBeNull();
  });

  it("scrolls up with start alignment", () => {
    expect(
      planScrollToActiveRow({
        activeRow: 2,
        rowCount: 100,
        rangeStartIndex: 10,
        rangeEndIndex: 20,
      }),
    ).toEqual({ index: 2, align: "start" });
  });

  it("scrolls down with end alignment", () => {
    expect(
      planScrollToActiveRow({
        activeRow: 50,
        rowCount: 100,
        rangeStartIndex: 10,
        rangeEndIndex: 20,
      }),
    ).toEqual({ index: 50, align: "end" });
  });

  it("ignores null or out-of-range rows", () => {
    expect(
      planScrollToActiveRow({
        activeRow: null,
        rowCount: 10,
        rangeStartIndex: 0,
        rangeEndIndex: 5,
      }),
    ).toBeNull();
    expect(
      planScrollToActiveRow({
        activeRow: 99,
        rowCount: 10,
        rangeStartIndex: 0,
        rangeEndIndex: 5,
      }),
    ).toBeNull();
  });
});