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
  <>
      <div
        className={cn(
          "hidden flex-wrap items-baseline gap-0 font-mono text-[13px] tabular-nums lg:flex",
          className,
        )}
        data-slot="ledger-strip"
      >
        {items.map((item, index) => (
          <span key={item.label} className="inline-flex min-w-0 items-baseline">
            {index > 0 ? <span className="leader" aria-hidden /> : null}
            <span className="inline-flex items-baseline gap-2 whitespace-nowrap">
              <span className="font-serif text-[2.125rem] leading-none font-normal">
                {item.value}
              </span>
              <span className="text-muted">{item.label}</span>
            </span>
          </span>
        ))}
      </div>

      <div
        className={cn(
          "flex flex-col gap-2 font-mono text-[13px] tabular-nums lg:hidden",
          className,
        )}
        data-slot="ledger-strip-mobile"
      >
        {items.map((item) => (
          <div key={item.label} className="flex items-baseline gap-2">
            <span className="font-serif text-[1.75rem] leading-none font-normal">
              {item.value}
            </span>
            <span className="leader min-w-6" aria-hidden />
            <span className="text-muted whitespace-nowrap">{item.label}</span>
          </div>
        ))}
      </div>
    </>
  );
}

export { LedgerStrip };