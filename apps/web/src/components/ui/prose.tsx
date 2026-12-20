import * as React from "react";
import { cn } from "@/lib/cn";

function Prose({
  className,
  children,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div className={cn("prose-docs", className)} {...props}>
      {children}
    </div>
  );
}

export { Prose };