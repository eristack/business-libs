import * as React from "react";
import { cn } from "@/lib/cn";
import { Container } from "@/components/ui/container";

type PageHeaderProps = {
  label?: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  size?: "xl" | "l";
  meta?: React.ReactNode;
  className?: string;
};

function PageHeader({
  label,
  title,
  lede,
  size = "l",
  meta,
  className,
}: PageHeaderProps) {
  return (
    <header data-slot="page-header" className={cn("pb-10 pt-4 lg:pt-8", className)}>
      <Container>
        {label ? <p className="section-eyebrow mb-4">{label}</p> : null}
        <h1
          className={cn(
            "text-foreground",
            size === "xl" ? "type-display-xl" : "type-display-l",
          )}
        >
          {title}
        </h1>
        {lede ? (
          <p className="mt-5 max-w-[56ch] text-lg leading-[1.55] text-muted">
            {lede}
          </p>
        ) : null}
        {meta ? <div className="mt-5 type-data text-muted">{meta}</div> : null}
      </Container>
    </header>
  );
}

export { PageHeader };