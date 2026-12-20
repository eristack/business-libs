import * as React from "react";
import { cn } from "@/lib/cn";

type SectionProps = React.ComponentProps<"section"> & {
  label?: string;
  tone?: "default" | "inverted" | "cta";
};

function Section({
  label,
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
        "py-12 lg:py-20",
        tone === "inverted" && "bg-band-bg text-band-fg",
        tone === "cta" && "stack-grid cta-glow bg-band-bg text-band-fg",
        className,
      )}
      {...props}
    >
      <div className="container-page">
        {label ? (
          <div className="max-w-3xl">
            <p className="section-eyebrow mb-4">{label}</p>
          </div>
        ) : null}
        <div className={label ? "mt-0" : undefined}>{children}</div>
      </div>
    </section>
  );
}

export { Section };