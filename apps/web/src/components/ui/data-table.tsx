import * as React from "react";
import { cn } from "@/lib/cn";

function Table({
  className,
  children,
  ...props
}: React.ComponentProps<"table">) {
  return (
    <div className="overflow-x-auto rounded-[var(--radius-card)] border border-border">
      <table
        data-slot="data-table"
        className={cn("w-full border-collapse text-[15px] bg-surface-raised", className)}
        {...props}
      >
        {children}
      </table>
    </div>
  );
}

function THead({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      className={cn("text-xs font-medium text-muted", className)}
      {...props}
    />
  );
}

type TRowProps = React.ComponentProps<"tr"> & {
  href?: string;
};

function TRow({ href, className, children, ...props }: TRowProps) {
  return (
    <tr
      className={cn(
        "border-b border-border last:border-b-0",
        href && "group hover:bg-surface/50",
        className,
      )}
      data-row-href={href}
      {...props}
    >
      {children}
    </tr>
  );
}

type TCellProps = React.ComponentProps<"td"> & {
  priority?: "high" | "low";
};

function TCell({ priority = "high", className, ...props }: TCellProps) {
  return (
    <td
      className={cn(
        "px-4 py-3 align-baseline",
        priority === "low" && "hidden md:table-cell",
        className,
      )}
      {...props}
    />
  );
}

function THeaderCell({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      className={cn(
        "border-b border-border px-4 py-2.5 text-left font-medium",
        className,
      )}
      {...props}
    />
  );
}

export { Table, THead, TRow, TCell, THeaderCell };