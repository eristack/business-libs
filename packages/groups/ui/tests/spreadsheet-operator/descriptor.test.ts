import { describe, expect, it } from "vitest";
import {
  buildGridDescriptor,
  columnCellKind,
  columnLabels,
  navKindFromCellKind,
  type OperatorColumn,
} from "../../src/spreadsheet-operator/index.js";

type Line = { qty: string; total: string; locked: boolean };

const columns: OperatorColumn<Line>[] = [
  { key: "qty", label: "Qty", kind: "input" },
  { key: "pick", label: "Pick", kind: "select" },
  { key: "note", label: "Note", kind: "value" },
  { key: "total", label: "Total", kind: "derived" },
  {
    key: "memo",
    label: "Memo",
    kind: (row) => (row.locked ? "readonly" : "input"),
  },
];

describe("navKindFromCellKind", () => {
  it("maps presentation kinds to operator navigation kinds", () => {
    expect(navKindFromCellKind("input")).toBe("editable");
    expect(navKindFromCellKind("select")).toBe("select");
    expect(navKindFromCellKind("readonly")).toBe("readonly");
    expect(navKindFromCellKind("value")).toBe("display");
    expect(navKindFromCellKind("derived")).toBe("display");
  });
});

describe("buildGridDescriptor", () => {
  it("returns descriptor shape with fieldKey and nav kinds", () => {
    const rows: Line[] = [{ qty: "1", total: "10", locked: false }];
    const descriptor = buildGridDescriptor({
      id: "lines",
      rows,
      columns,
    });
    expect(descriptor.id).toBe("lines");
    expect(descriptor.rowCount).toBe(1);
    expect(descriptor.colCount).toBe(5);
    expect(descriptor.cellAt({ row: 0, col: 0 })).toEqual({
      kind: "editable",
      fieldKey: "qty",
    });
    expect(descriptor.cellAt({ row: 0, col: 1 }).kind).toBe("select");
    expect(descriptor.cellAt({ row: 0, col: 2 }).kind).toBe("display");
    expect(descriptor.cellAt({ row: 0, col: 3 }).kind).toBe("display");
    expect(descriptor.cellAt({ row: 0, col: 4 })).toEqual({
      kind: "editable",
      fieldKey: "memo",
    });
    expect(descriptor.cellAt({ row: 9, col: 0 })).toEqual({ kind: "display" });
  });

  it("locks a row-dependent column as readonly", () => {
    const locked: Line = { qty: "1", total: "10", locked: true };
    expect(columnCellKind(columns[4]!, locked, 0)).toBe("readonly");
    const descriptor = buildGridDescriptor({
      id: "lines",
      rows: [locked],
      columns,
    });
    expect(descriptor.cellAt({ row: 0, col: 4 }).kind).toBe("readonly");
  });

  it("exposes column labels for the status bar", () => {
    expect(columnLabels(columns)).toEqual([
      "Qty",
      "Pick",
      "Note",
      "Total",
      "Memo",
    ]);
  });
});
