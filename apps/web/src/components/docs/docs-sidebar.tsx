import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { DocsNavTree } from "@/components/docs/docs-nav-tree";
import type { DocNavSection } from "@/lib/docs";
import { getPackage, packageDisplayTitle } from "@/lib/site-data";

type DocsSidebarProps = {
  packageSlug: string;
  sections: DocNavSection[];
};

export async function DocsSidebar({
  packageSlug,
  sections,
}: DocsSidebarProps) {
  const t = await getTranslations("docsNav");
  const tArticle = await getTranslations("docsArticle");
  const pkg = getPackage(packageSlug)!;
  const packageTitle = packageDisplayTitle(pkg);

  return (
    <aside className="flex max-h-[calc(100dvh-5rem)] min-w-0 w-[264px] flex-col gap-6">
      <Link
        href="/docs"
        className="shrink-0 text-sm text-muted transition-colors duration-120 hover:text-foreground"
      >
        {t("allPackages")}
      </Link>

      <div className="min-w-0">
        <p className="text-lg font-semibold leading-tight tracking-tight text-foreground">
          {packageTitle}
        </p>
        <p className="mt-1 type-data text-muted">{pkg.name}</p>
      </div>

      <nav
        aria-label={t("pagesLabel")}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain pt-2 [-webkit-overflow-scrolling:touch]"
      >
        <DocsNavTree
          sections={sections}
          overviewLabel={tArticle("overviewNav")}
        />
      </nav>
    </aside>
  );
}