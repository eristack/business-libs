"use client";

import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { DocNavSection } from "@/lib/docs";
import { pageNavLabel } from "@/lib/doc-nav";

type DocsNavTreeProps = {
  sections: DocNavSection[];
  onNavigate?: () => void;
};

function NavPageList({
  pages,
  pathname,
  onNavigate,
}: {
  pages: DocNavSection["pages"];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <ul className="flex flex-col gap-0.5">
      {pages.map((page) => {
        const active = pathname === page.href;
        return (
          <li key={page.slug}>
            <Link
              href={page.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative block rounded-md border-l-2 py-2 pr-2.5 pl-2.5 text-[13px] leading-snug transition-[color,background-color,border-color]",
                active
                  ? "border-primary bg-primary/12 font-semibold text-foreground shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--brand-primary)_18%,transparent)]"
                  : "border-transparent font-medium text-foreground/82 hover:border-primary/35 hover:bg-surface-raised hover:text-foreground",
              )}
            >
              {pageNavLabel(page)}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function DocsNavTree({ sections, onNavigate }: DocsNavTreeProps) {
  const pathname = usePathname();
  const useFlatList =
    sections.length === 1 &&
    (sections[0]?.folder === null || sections[0]?.label === "Start");

  if (useFlatList) {
    const pages = sections.flatMap((section) => section.pages);
    return (
      <nav aria-label="Pages in this library" className="flex flex-col">
        <NavPageList
          pages={pages}
          pathname={pathname}
          onNavigate={onNavigate}
        />
      </nav>
    );
  }

  return (
    <nav aria-label="Pages in this library" className="flex flex-col gap-1">
      {sections.map((section) => {
        const containsActive = section.pages.some((page) => pathname === page.href);
        const labelClassName = section.folder
          ? "font-mono text-[11px] font-semibold tracking-normal text-foreground/85 normal-case"
          : "text-[10px] font-bold tracking-[0.14em] text-foreground/75 uppercase";

        return (
          <details
            key={`${section.folder ?? "start"}-${section.label}`}
            open={containsActive}
            className="group rounded-lg border border-transparent open:border-border/60 open:bg-surface-raised/40"
          >
            <summary
              className={cn(
                "cursor-pointer list-none px-2 py-2 marker:content-none [&::-webkit-details-marker]:hidden",
                "rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
              )}
            >
              <span className={labelClassName}>{section.label}</span>
            </summary>
            <div className="px-1 pb-2">
              <NavPageList
                pages={section.pages}
                pathname={pathname}
                onNavigate={onNavigate}
              />
            </div>
          </details>
        );
      })}
    </nav>
  );
}