"use client";

import * as React from "react";
import type { NodeId } from "@/lib/cli/flows";

/** `api` is the box around the checks and modules. It is a line's end, never a step. */
export type Place = NodeId | "api";
type Box = { top: number; left: number; right: number; bottom: number };
type Line = { from: Place; to: Place };

const middle = (from: number, to: number) => (from + to) / 2;
const clamp = (value: number, from: number, to: number) => Math.min(Math.max(value, from), to);

/** Straight where the boxes face each other, curved where they do not. */
function pathBetween(a: Box, b: Box): string {
  const narrow = a.right - a.left <= b.right - b.left ? a : b;
  const wide = narrow === a ? b : a;
  if (a.bottom <= b.top || b.bottom <= a.top) {
    const at = middle(narrow.left, narrow.right);
    const far = clamp(at, wide.left + 16, wide.right - 16);
    const [ax, bx] = narrow === a ? [at, far] : [far, at];
    const [ay, by] = a.bottom <= b.top ? [a.bottom, b.top] : [a.top, b.bottom];
    const half = middle(ay, by);
    return `M${ax} ${ay} C${ax} ${half} ${bx} ${half} ${bx} ${by}`;
  }
  const [ax, bx] = a.right <= b.left ? [a.right, b.left] : [a.left, b.right];
  const ay = middle(a.top, a.bottom);
  const by = middle(b.top, b.bottom);
  const half = middle(ax, bx);
  return `M${ax} ${ay} C${half} ${ay} ${half} ${by} ${bx} ${by}`;
}

/** Lines between the parts. They follow the real positions, so the parts can wrap and grow freely. */
export function Links({
  lines,
  active,
  scene,
  shape,
}: {
  lines: Line[];
  active: Line | null;
  scene: React.RefObject<HTMLDivElement | null>;
  /** Changes when parts come or go. */
  shape: string;
}) {
  const [boxes, setBoxes] = React.useState<Partial<Record<Place, Box>>>({});

  React.useEffect(() => {
    const root = scene.current;
    if (!root) return;
    const nodes = [...root.querySelectorAll<HTMLElement>("[data-node]")];
    const observer = new ResizeObserver(() => {
      const origin = root.getBoundingClientRect();
      setBoxes(
        Object.fromEntries(
          nodes.map((node) => {
            const rect = node.getBoundingClientRect();
            return [
              node.dataset.node,
              {
                bottom: rect.bottom - origin.top,
                left: rect.left - origin.left,
                right: rect.right - origin.left,
                top: rect.top - origin.top,
              },
            ];
          }),
        ),
      );
    });
    observer.observe(root);
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [scene, shape]);

  const draw = (line: Line) => {
    const from = boxes[line.from];
    const to = boxes[line.to];
    return from && to && from !== to ? pathBetween(from, to) : null;
  };
  const activePath = active ? draw(active) : null;

  return (
    <>
      <svg aria-hidden className="pointer-events-none absolute inset-0 hidden size-full md:block">
        {lines.map((line) => {
          const path = draw(line);
          return path ? (
            <path key={`${line.from}-${line.to}`} d={path} fill="none" stroke="var(--border-strong)" />
          ) : null;
        })}
      </svg>
      {activePath ? (
        <svg aria-hidden className="pointer-events-none absolute inset-0 z-10 size-full">
          <path d={activePath} fill="none" stroke="var(--brand-primary)" strokeWidth="2" />
          <circle
            key={activePath}
            r="4"
            fill="var(--brand-primary)"
            className="cli-request-dot"
            style={{ offsetPath: `path("${activePath}")` }}
          />
        </svg>
      ) : null}
    </>
  );
}
