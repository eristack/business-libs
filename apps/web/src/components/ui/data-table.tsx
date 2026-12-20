import * as React from "react";
import { cn } from "@/lib/cn";

function Table({
  className,
  children,
  ...props
}: React.ComponentProps<"table">) {
  return (
    <div className="overflow-x-auto">
      <table
        data-slot="data-table"
        className={cn("w-full border-collapse text-[15px]", className)}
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
      className={cn(
        "font-mono text-[11px] tracking-[0.08em] text-muted uppercase",
        className,
      )}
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
        "border-b border-border",
        href && "group hover:[&_a]:underline",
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
        "py-3.5 align-baseline",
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
        "border-t border-b border-rule py-2.5 text-left font-normal",
        className,
      )}
      {...props}
    />
  );
}

export { Table, THead, TRow, TCell, THeaderCell };