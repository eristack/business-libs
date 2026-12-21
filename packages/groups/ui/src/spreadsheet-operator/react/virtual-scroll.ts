export type ActiveRowScrollInput = {
  readonly activeRow: number | null;
  readonly rowCount: number;
  /** First visible row index (inclusive), from the virtualizer range. */
  readonly rangeStartIndex: number;
  /** Last visible row index (inclusive), from the virtualizer range. */
  readonly rangeEndIndex: number;
};

export type ActiveRowScrollPlan = {
  readonly index: number;
  readonly align: "start" | "end";
};

/**
 * When the operator's active row is outside the virtual window, returns the
 * `scrollToIndex` target and alignment; otherwise `null` (no scroll needed).
 */
export function planScrollToActiveRow(input: ActiveRowScrollInput): ActiveRowScrollPlan | null {
  const { activeRow, rowCount, rangeStartIndex, rangeEndIndex } = input;
  if (activeRow === null) return null;
  if (activeRow < 0 || activeRow >= rowCount) return null;
  if (activeRow >= rangeStartIndex && activeRow <= rangeEndIndex) return null;
  if (activeRow < rangeStartIndex) {
    return { index: activeRow, align: "start" };
  }
  return { index: activeRow, align: "end" };
}