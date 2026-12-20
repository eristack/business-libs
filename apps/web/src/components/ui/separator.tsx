import type * as React from "react";
import { Rule } from "@/components/ui/rule";

/** @deprecated Use `Rule` */
function Separator(props: React.ComponentProps<typeof Rule>) {
  return <Rule {...props} />;
}

export { Separator };