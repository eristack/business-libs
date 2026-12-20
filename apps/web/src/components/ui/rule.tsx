import * as React from "react";
import { cn } from "@/lib/cn";

type RuleProps = React.ComponentProps<"hr"> & {
  strong?: boolean;
};

function Rule({ strong = false, className, ...props }: RuleProps) {
  return (
    <hr
      data-slot="rule"
      role="presentation"
      className={cn(
        "border-0",
        strong ? "rule-strong" : "rule-hair",
        className,
      )}
      {...props}
    />
  );
}

export { Rule };