import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { DocMeta } from "@/lib/docs";
import { pageNavLabel } from "@/lib/doc-nav";

type DocsPagerProps = {
  pages: DocMeta[];
  currentSlug: string;
  overviewLabel?: string;
};

export async function DocsPager({
  pages,
  currentSlug,
  overviewLabel,
}: DocsPagerProps) {
  const t = await getTranslations("docsPager");
  const tArticle = await getTranslations("docsArticle");
  const overview = overviewLabel ?? tArticle("overviewNav");

  const index = pages.findIndex((page) => page.slug === currentSlug);
  if (index === -1) return null;

  const prev = index > 0 ? pages[index - 1] : null;
  const next = index < pages.length - 1 ? pages[index + 1] : null;

  if (!prev && !next) return null;

  return (
    <nav
      aria-label="Documentation pages"
      className="mt-12 grid gap-3 border-t border-border pt-8 sm:grid-cols-2"
    >
      {prev ? (
        <Link
          href={prev.href}
          className="group flex flex-col gap-1 rounded-[var(--radius-card)] border border-border bg-surface p-4 no-underline transition-colors hover:border-[var(--brand-primary-action)]/40"
        >
          <span className="type-label">{t("previous")}</span>
          <span className="text-base font-medium leading-snug text-foreground">
            {pageNavLabel(prev, overview)}
          </span>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link
          href={next.href}
          className="group flex flex-col gap-1 rounded-[var(--radius-card)] border border-border bg-surface p-4 text-right no-underline transition-colors hover:border-[var(--brand-primary-action)]/40 sm:col-start-2"
        >
          <span className="type-label">{t("next")}</span>
          <span className="text-base font-medium leading-snug text-foreground">
            {pageNavLabel(next, overview)}
          </span>
        </Link>
      ) : null}
    </nav>
  );
}