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
      className="mt-12 border-t border-rule pt-0"
    >
      {prev ? (
        <Link
          href={prev.href}
          className="group flex flex-col gap-1 border-b border-border py-5 transition-colors duration-120 hover:underline"
        >
          <span className="type-label">{t("previous")}</span>
          <span className="font-serif text-xl leading-snug text-foreground">
            {pageNavLabel(prev, overview)}
          </span>
        </Link>
      ) : null}
      {next ? (
        <Link
          href={next.href}
          className="group flex flex-col gap-1 border-b border-border py-5 text-right transition-colors duration-120 hover:underline"
        >
          <span className="type-label">{t("next")}</span>
          <span className="font-serif text-xl leading-snug text-foreground">
            {pageNavLabel(next, overview)}
          </span>
        </Link>
      ) : null}
    </nav>
  );
}