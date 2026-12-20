import * as React from "react";
import { cn } from "@/lib/cn";

function Container({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="container"
      className={cn("container-page", className)}
      {...props}
    />
  );
}

export { Container };