import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { DocsMobileNav } from "@/components/docs/docs-mobile-nav";
import { DocsSidebar } from "@/components/docs/docs-sidebar";
import {
  isDocPackageSlug,
  listDocNavSections,
  listDocs,
} from "@/lib/docs";

type DocsPackageLayoutProps = {
  children: React.ReactNode;
  params: Promise<{ locale: string; package: string }>;
};

export default async function DocsPackageLayout({
  children,
  params,
}: DocsPackageLayoutProps) {
  const { package: packageSlug } = await params;
  if (!isDocPackageSlug(packageSlug)) notFound();

  const pages = listDocs(packageSlug);
  if (pages.length === 0) notFound();

  const sections = listDocNavSections(packageSlug);
  const tArticle = await getTranslations("docsArticle");

  return (
    <div className="border-t border-border bg-neutral">
      <div className="container-docs flex flex-col gap-6 py-8 lg:flex-row lg:gap-10 lg:py-12">
        <div className="hidden shrink-0 lg:block">
          <DocsSidebar packageSlug={packageSlug} sections={sections} />
        </div>
        <div className="min-w-0 flex-1">
          <DocsMobileNav
            sections={sections}
            overviewLabel={tArticle("overviewNav")}
          />
          {children}
        </div>
      </div>
    </div>
  );
}