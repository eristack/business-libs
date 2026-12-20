import { notFound } from "next/navigation";
import { DocsMobileNav } from "@/components/docs/docs-mobile-nav";
import { DocsSidebar } from "@/components/docs/docs-sidebar";
import {
  getDocPackages,
  isDocPackageSlug,
  listDocNavSections,
  listDocs,
} from "@/lib/docs";
import { getPackageRelease } from "@/lib/package-meta";
import { getPackage, packageDisplayTitle } from "@/lib/site-data";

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

  const pkg = getPackage(packageSlug)!;
  const release = getPackageRelease(pkg);
  const sections = listDocNavSections(packageSlug);

  const libraryOptions = getDocPackages().map((item) => ({
    slug: item.slug,
    title: packageDisplayTitle(item),
    name: item.name,
    category: item.category,
  }));

  return (
    <div className="min-h-[calc(100dvh-3.5rem)] border-t border-border bg-neutral">
      <div className="container-docs flex flex-col gap-8 py-8 lg:flex-row lg:gap-10 xl:gap-14 lg:py-10">
        <div className="hidden min-w-0 shrink-0 lg:block lg:w-72 xl:w-80">
          <div className="sticky top-[4.5rem] overflow-visible pr-1">
            <DocsSidebar
              packageSlug={packageSlug}
              sections={sections}
              libraryOptions={libraryOptions}
            />
          </div>
        </div>
        <div className="min-w-0 flex-1 lg:max-w-[48rem] xl:max-w-[52rem]">
          <DocsMobileNav
            packageSlug={packageSlug}
            packageTitle={packageDisplayTitle(pkg)}
            sections={sections}
            libraryOptions={libraryOptions}
            version={release.version}
            npmHref={release.npmHref}
          />
          {children}
        </div>
      </div>
    </div>
  );
}
