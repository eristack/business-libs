import { describe, expect, it } from "vitest";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { GridDescriptor } from "../../src/spreadsheet-operator/index.js";
import { SpreadsheetScopeProvider } from "../../src/spreadsheet-operator/react/index.js";
import { VirtualRows } from "../../src/spreadsheet-operator/react/virtual.js";

describe("spreadsheet-operator/react/virtual", () => {
  it("renders VirtualRows with positioned slices", () => {
    const virtualRows = [
      { key: 0, index: 0, start: 0, end: 40, size: 40, lane: 0 },
      { key: 1, index: 1, start: 40, end: 80, size: 40, lane: 0 },
    ];
    const html = renderToStaticMarkup(
      <VirtualRows virtualRows={virtualRows} totalSize={8000}>
        {(row) => <span data-row={row.index}>r{row.index}</span>}
      </VirtualRows>,
    );
    expect(html).toContain('data-virtual-row="0"');
    expect(html).toContain("r1");
    expect(html).toContain("height:8000px");
  });

  it("exports useVirtualGridRows hook", async () => {
    const mod = await import("../../src/spreadsheet-operator/react/virtual.js");
    expect(typeof mod.useVirtualGridRows).toBe("function");
    expect(typeof mod.planScrollToActiveRow).toBe("function");
    void createRef<HTMLDivElement>();
    const descriptor: GridDescriptor = {
      id: "big",
      rowCount: 3,
      colCount: 1,
      cellAt: () => ({ kind: "editable", fieldKey: "a" }),
    };
    void descriptor;
    void SpreadsheetScopeProvider;
  });
});