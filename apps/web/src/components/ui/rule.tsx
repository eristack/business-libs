import * as React from "react";
import { cn } from "@/lib/cn";

type RuleProps = React.ComponentProps<"hr">;

function Rule({ className, ...props }: RuleProps) {
  return (
    <hr
      role="presentation"
      className={cn("border-0 border-t border-border", className)}
      {...props}
    />
  );
}

export { Rule };