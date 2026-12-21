"use client";

import { useTranslations } from "next-intl";
import type { BlogHeading } from "@/lib/blog/reading";
import { useBlogTocSpy } from "@/components/blog/use-blog-toc-spy";

type BlogPostTocProps = {
  headings: BlogHeading[];
};

function TocList({
  headings,
  activeId,
  onNavigate,
}: {
  headings: BlogHeading[];
  activeId: string;
  onNavigate?: (id: string) => void;
}) {
  if (headings.length === 0) return null;

  return (
    <ul className="blog-toc__list">
      {headings.map((heading) => (
        <li key={heading.id}>
          <a
            href={`#${heading.id}`}
            className="blog-toc__link"
            data-depth={String(heading.depth)}
            data-active={activeId === heading.id ? "true" : undefined}
            onClick={(event) => {
              if (!onNavigate) return;
              event.preventDefault();
              onNavigate(heading.id);
            }}
          >
            {heading.text}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function BlogPostTocMobile({ headings }: BlogPostTocProps) {
  const t = useTranslations("blog");
  const { activeId, scrollTo } = useBlogTocSpy(headings);

  if (headings.length === 0) return null;

  return (
    <details className="blog-post-toc-mobile blog-toc rounded-2xl border border-border bg-surface px-4 py-3">
      <summary className="cursor-pointer text-sm font-medium text-foreground">
        {t("onThisPage")}
      </summary>
      <div className="mt-3">
        <TocList headings={headings} activeId={activeId} onNavigate={scrollTo} />
      </div>
    </details>
  );
}

export function BlogPostTocAside({ headings }: BlogPostTocProps) {
  const t = useTranslations("blog");
  const { activeId } = useBlogTocSpy(headings);

  if (headings.length === 0) return null;

  return (
    <nav className="blog-post-toc-desktop blog-toc" aria-label={t("onThisPage")}>
      <p className="blog-toc__title">{t("onThisPage")}</p>
      <TocList headings={headings} activeId={activeId} />
    </nav>
  );
}