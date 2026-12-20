"use client";

import { ChevronRight } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { DocNavSection } from "@/lib/docs";
import { pageNavLabel } from "@/lib/doc-nav";

type DocsNavTreeProps = {
  sections: DocNavSection[];
  onNavigate?: () => void;
};

function isStartOverviewOnly(section: DocNavSection) {
  return (
    section.label === "Start" &&
    section.pages.length > 0 &&
    section.pages.every((page) => page.slug === "index")
  );
}

function expandSections(sections: DocNavSection[]) {
  const leading: DocNavSection["pages"] = [];
  const rest: DocNavSection[] = [];

  for (const section of sections) {
    if (isStartOverviewOnly(section)) {
      leading.push(...section.pages);
    } else {
      rest.push(section);
    }
  }

  return { leading, rest };
}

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
                "relative flex min-h-8 items-center rounded-md border-l-2 py-1.5 pr-2 pl-2.5 text-[13px] leading-snug transition-[color,background-color,border-color]",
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
  const { leading, rest } = expandSections(sections);

  const useFlatList =
    rest.length === 0 ||
    (rest.length === 1 &&
      (rest[0]?.folder === null || rest[0]?.label === "Start"));

  if (useFlatList) {
    const pages = [...leading, ...rest.flatMap((section) => section.pages)];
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
      {leading.length > 0 ? (
        <div className="mb-1">
          <NavPageList
            pages={leading}
            pathname={pathname}
            onNavigate={onNavigate}
          />
        </div>
      ) : null}
      {rest.map((section) => {
        const containsActive = section.pages.some(
          (page) => pathname === page.href,
        );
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
                "flex cursor-pointer list-none items-center justify-between gap-2 px-2 py-1.5 marker:content-none [&::-webkit-details-marker]:hidden",
                "rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
              )}
            >
              <span className={labelClassName}>{section.label}</span>
              <ChevronRight
                className="size-3.5 shrink-0 text-muted transition-transform group-open:rotate-90"
                aria-hidden
              />
            </summary>
            <div className="px-1 pb-1.5">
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