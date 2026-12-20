import * as React from "react";
import { cn } from "@/lib/cn";

type SectionProps = React.ComponentProps<"section"> & {
  label?: string;
  strong?: boolean;
  tone?: "default" | "inverted";
};

function Section({
  label,
  strong = true,
  tone = "default",
  className,
  children,
  id,
  ...props
}: SectionProps) {
  return (
    <section
      id={id}
      data-slot="section"
      className={cn(
        strong ? "rule-strong" : "rule-hair",
        "py-12 lg:py-[4.5rem]",
        tone === "inverted" && "bg-band-bg text-band-fg",
        className,
      )}
      {...props}
    >
      <div className="container-page">
        {label ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-6">
            <div className="lg:col-span-3">
              <p className="section-label">{label}</p>
            </div>
            <div className="lg:col-span-9">{children}</div>
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  );
}

export { Section };