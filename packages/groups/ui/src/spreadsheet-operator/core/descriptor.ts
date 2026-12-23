import type { CellAddress, CellNavKind, GridDescriptor } from "./types.js";

/** Presentation kind (colours) used by ERP grids. */
export type SpreadsheetCellKind =
  | "input"
  | "select"
  | "value"
  | "derived"
  | "readonly";

/** Presentation kind (colours) → operator navigation kind (keyboard). */
export function navKindFromCellKind(kind: SpreadsheetCellKind): CellNavKind {
  switch (kind) {
    case "input":
      return "editable";
    case "select":
      return "select";
    case "readonly":
      return "readonly";
    case "value":
    case "derived":
      return "display";
  }
}

export type OperatorColumn<Row> = {
  /** Echoed as `fieldKey` on commit effects. */
  readonly key: string;
  /** Header label for the status bar ("Row 2 · Rate"). */
  readonly label: string;
  /** Presentation kind; may depend on the row (derived roles, locked lines). */
  readonly kind:
    | SpreadsheetCellKind
    | ((row: Row, rowIndex: number) => SpreadsheetCellKind);
};

export function columnCellKind<Row>(
  column: OperatorColumn<Row>,
  row: Row,
  rowIndex: number,
): SpreadsheetCellKind {
  return typeof column.kind === "function"
    ? column.kind(row, rowIndex)
    : column.kind;
}

/** Build a stable `GridDescriptor` from a row array and a column model. */
export function buildGridDescriptor<Row>(input: {
  id: string;
  rows: readonly Row[];
  columns: readonly OperatorColumn<Row>[];
}): GridDescriptor {
  const { id, rows, columns } = input;
  return {
    id,
    rowCount: rows.length,
    colCount: columns.length,
    cellAt: ({ row, col }: CellAddress) => {
      const column = columns[col];
      const line = rows[row];
      if (!column || line === undefined) {
        return { kind: "display" };
      }
      return {
        kind: navKindFromCellKind(columnCellKind(column, line, row)),
        fieldKey: column.key,
      };
    },
  };
}

export function columnLabels<Row>(
  columns: readonly OperatorColumn<Row>[],
): readonly string[] {
  return columns.map((column) => column.label);
}
