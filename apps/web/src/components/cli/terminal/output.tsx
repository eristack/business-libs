"use client";

const LIMIT = 400;

export type TermLine = {
  id: number;
  kind: "out" | "err" | "in" | "muted" | "note";
  text: string;
};

function lineClass(text: string): string {
  if (text.startsWith("+") && !text.startsWith("+++")) return "text-[#4ade80]";
  if ((text.startsWith("-") || text.startsWith("−")) && !text.startsWith("---")) {
    return "text-[#f87171]";
  }
  return "";
}

export function OutputBlock({
  lines,
  expanded,
  onShowAll,
  showAll,
  linesLeft,
}: {
  lines: TermLine[];
  expanded: boolean;
  onShowAll: () => void;
  showAll: string;
  linesLeft: (count: number) => string;
}) {
  const hidden = !expanded && lines.length > LIMIT ? lines.length - LIMIT : 0;
  const shown = hidden > 0 ? lines.slice(0, LIMIT) : lines;
  return (
    <div>
      {shown.map((line) => (
        <div
          key={line.id}
          className={
            line.kind === "muted" || line.kind === "note"
              ? "whitespace-pre-wrap [overflow-wrap:anywhere] text-[color-mix(in_srgb,var(--specimen-fg)_55%,transparent)]"
              : `whitespace-pre-wrap [overflow-wrap:anywhere] ${lineClass(line.text)}`
          }
        >
          {line.text || " "}
        </div>
      ))}
      {hidden > 0 ? (
        <div className="mt-1 flex flex-wrap items-center gap-2 text-[color-mix(in_srgb,var(--specimen-fg)_55%,transparent)]">
          <span>{linesLeft(hidden)}</span>
          <button
            type="button"
            onClick={onShowAll}
            className="rounded-[var(--radius-control)] border border-[color-mix(in_srgb,var(--specimen-fg)_25%,transparent)] px-2 py-0.5 text-[var(--specimen-fg)]"
          >
            {showAll}
          </button>
        </div>
      ) : null}
    </div>
  );
}
