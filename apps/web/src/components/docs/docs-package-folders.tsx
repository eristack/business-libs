import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { SiteNavGroup } from "@/lib/site-data";
import { docsFor } from "@/lib/site-data";

type DocsPackageFoldersProps = {
  packageSlug: string;
  nav: SiteNavGroup[];
};

export async function DocsPackageFolders({
  packageSlug,
  nav,
}: DocsPackageFoldersProps) {
  const folderGroups = nav.filter((group) => group.folder !== null);
  if (folderGroups.length === 0) return null;

  const t = await getTranslations("docsHub");
  const docPages = docsFor(packageSlug);

  return (
    <section className="mt-10 border-t border-border pt-8">
      <h2 className="text-lg font-semibold text-foreground">
        {t("subLibraries")}
      </h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {folderGroups.map((group) => {
          const indexSlug = group.pages.includes(group.folder!) ? group.folder! : group.pages[0]!;
          const page = docPages.find((item) => item.slug === indexSlug);
          return (
            <li key={group.folder}>
              <Link
                href={`/docs/${packageSlug}/${indexSlug}`}
                className="block rounded-xl border border-border bg-surface px-4 py-3 transition-colors hover:border-primary/30 hover:bg-surface-raised"
              >
                <span className="font-mono text-sm font-medium text-foreground">
                  {group.label}
                </span>
                {page?.title ? (
                  <span className="mt-1 block text-sm text-foreground/90">
                    {page.title}
                  </span>
                ) : null}
                {page?.description ? (
                  <span className="mt-1 block text-xs text-muted">
                    {page.description}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}