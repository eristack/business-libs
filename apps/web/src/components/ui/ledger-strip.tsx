import { cn } from "@/lib/cn";

export type LedgerStripItem = {
  label: string;
  value: string;
};

type LedgerStripProps = {
  items: LedgerStripItem[];
  className?: string;
};

function LedgerStrip({ items, className }: LedgerStripProps) {
  return (
    <ul
      className={cn(
        "grid grid-cols-2 gap-3 sm:grid-cols-4",
        className,
      )}
      data-slot="stat-tiles"
    >
      {items.map((item) => (
        <li key={item.label} className="stat-tile">
          <p className="type-display-m text-foreground tabular-nums">{item.value}</p>
          <p className="mt-1 text-sm text-muted">{item.label}</p>
        </li>
      ))}
    </ul>
  );
}

export { LedgerStrip };