import { useVirtualizer, type VirtualItem } from "@tanstack/react-virtual";
import {
  createElement,
  useLayoutEffect,
  useMemo,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from "react";
import type { GridId } from "../index.js";
import { useSpreadsheetScope } from "./scope.js";
import { planScrollToActiveRow } from "./virtual-scroll.js";

export { planScrollToActiveRow, type ActiveRowScrollInput, type ActiveRowScrollPlan } from "./virtual-scroll.js";

export type UseVirtualGridRowsOptions = {
  gridId: GridId;
  rowCount: number;
  parentRef: RefObject<HTMLElement | null>;
  estimateSize: number | ((index: number) => number);
  overscan?: number;
};

export type UseVirtualGridRowsResult = {
  virtualizer: ReturnType<typeof useVirtualizer<HTMLElement, Element>>;
  virtualRows: VirtualItem[];
  totalSize: number;
};

/**
 * Row virtualizer for a scrollable grid body. Scrolls the active operator row into view on navigation.
 */
export function useVirtualGridRows({
  gridId,
  rowCount,
  parentRef,
  estimateSize,
  overscan = 5,
}: UseVirtualGridRowsOptions): UseVirtualGridRowsResult {
  const { state } = useSpreadsheetScope();

  const estimate = useMemo(() => {
    if (typeof estimateSize === "number") {
      return () => estimateSize;
    }
    return estimateSize;
  }, [estimateSize]);

  const virtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => parentRef.current,
    estimateSize: estimate,
    overscan,
  });

  const virtualRows = virtualizer.getVirtualItems();
  const totalSize = virtualizer.getTotalSize();

  const activeRow =
    state.mode !== "inactive" && state.gridId === gridId ? state.address.row : null;

  useLayoutEffect(() => {
    if (virtualRows.length === 0) return;
    const rangeStartIndex = virtualRows[0]!.index;
    const rangeEndIndex = virtualRows[virtualRows.length - 1]!.index;
    const plan = planScrollToActiveRow({
      activeRow,
      rowCount,
      rangeStartIndex,
      rangeEndIndex,
    });
    if (!plan) return;
    virtualizer.scrollToIndex(plan.index, { align: plan.align });
  }, [activeRow, rowCount, virtualizer, virtualRows]);

  return { virtualizer, virtualRows, totalSize };
}

export type VirtualRowsProps = {
  virtualRows: readonly VirtualItem[];
  totalSize: number;
  children: (row: VirtualItem) => ReactNode;
  className?: string;
  style?: Record<string, string | number>;
};

/**
 * Inner row container for `useVirtualGridRows`: sets total height and absolutely positions each row.
 */
export function VirtualRows({
  virtualRows,
  totalSize,
  children,
  className,
  style,
}: VirtualRowsProps): ReactElement {
  return createElement(
    "div",
    {
      className,
      style: {
        height: totalSize,
        width: "100%",
        position: "relative",
        ...style,
      },
    },
    virtualRows.map((row) =>
      createElement(
        "div",
        {
          key: row.key,
          "data-virtual-row": row.index,
          style: {
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: row.size,
            transform: `translateY(${row.start}px)`,
          },
        },
        children(row),
      ),
    ),
  );
}