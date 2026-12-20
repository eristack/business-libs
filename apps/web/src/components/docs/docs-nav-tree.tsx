"use client";

import { folderLabel } from "@/lib/labels";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import type { DocNavSection } from "@/lib/docs";
import { pageNavLabel } from "@/lib/doc-nav";

type DocsNavTreeProps = {
  sections: DocNavSection[];
  overviewLabel?: string;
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
  overviewLabel,
  onNavigate,
}: {
  pages: DocNavSection["pages"];
  pathname: string;
  overviewLabel: string;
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
                "flex min-h-9 items-center rounded-[var(--radius-control)] px-3 py-2 text-sm leading-snug transition-colors duration-120",
                active
                  ? "bg-surface font-medium text-foreground"
                  : "text-muted hover:bg-surface/60 hover:text-foreground",
              )}
            >
              {pageNavLabel(page, overviewLabel)}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function DocsNavTree({
  sections,
  overviewLabel = "Overview",
  onNavigate,
}: DocsNavTreeProps) {
  const pathname = usePathname();
  const { leading, rest } = expandSections(sections);

  const useFlatList =
    rest.length === 0 ||
    (rest.length === 1 &&
      (rest[0]?.folder === null || rest[0]?.label === "Start"));

  if (useFlatList) {
    const pages = [...leading, ...rest.flatMap((section) => section.pages)];
    return (
      <NavPageList
        pages={pages}
        pathname={pathname}
        overviewLabel={overviewLabel}
        onNavigate={onNavigate}
      />
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {leading.length > 0 ? (
        <NavPageList
          pages={leading}
          pathname={pathname}
          overviewLabel={overviewLabel}
          onNavigate={onNavigate}
        />
      ) : null}
      {rest.map((section) => {
        const containsActive = section.pages.some(
          (page) => pathname === page.href,
        );
        const summaryClass = section.folder
          ? "font-mono text-[11px] normal-case tracking-normal text-foreground"
          : "type-label";

        return (
          <details
            key={`${section.folder ?? "start"}-${section.label}`}
            open={containsActive}
            className="group border-b border-border pb-2"
          >
            <summary
              className={cn(
                "flex cursor-pointer list-none items-center justify-between gap-2 py-2 pl-1 marker:content-none [&::-webkit-details-marker]:hidden",
                "outline-none focus-visible:ring-2 focus-visible:ring-ring",
              )}
            >
              <span className={summaryClass}>{folderLabel(section.label)}</span>
              <span className="type-data text-muted group-open:hidden">+</span>
              <span className="type-data hidden text-muted group-open:inline">−</span>
            </summary>
            <div className="pb-1">
              <NavPageList
                pages={section.pages}
                pathname={pathname}
                overviewLabel={overviewLabel}
                onNavigate={onNavigate}
              />
            </div>
          </details>
        );
      })}
    </div>
  );
}