"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import type { DocHeading } from "@/lib/docs";

type DocsOnThisPageProps = {
  headings: DocHeading[];
  className?: string;
};

export function DocsOnThisPage({ headings, className }: DocsOnThisPageProps) {
  const t = useTranslations("docsOnPage");

  if (headings.length === 0) return null;

  return (
    <nav
      aria-labelledby="docs-on-this-page-heading"
      className={cn("sticky top-24 min-w-0", className)}
    >
      <p id="docs-on-this-page-heading" className="type-label mb-3">
        {t("title")}
      </p>
      <ul className="flex flex-col gap-2 border-l border-border pl-3">
        {headings.map((heading) => (
          <li key={heading.id}>
            <a
              href={`#${heading.id}`}
              className={cn(
                "block text-sm leading-snug text-muted transition-colors duration-120 hover:text-foreground hover:underline",
                heading.level === 3 && "pl-3",
              )}
            >
              {heading.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}