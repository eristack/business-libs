import { notFound } from "next/navigation";
import { DocsPackageIndex } from "@/components/docs/docs-package-index";
import type { AppLocale } from "@/i18n/routing";
import { getDoc, isDocPackageSlug, listDocsInNavOrder } from "@/lib/docs";
import { getPackage } from "@/lib/site-data";
import { docsPageMetadata } from "@/lib/seo";

type PageProps = {
  params: Promise<{ locale: string; package: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { locale, package: packageSlug } = await params;
  if (!isDocPackageSlug(packageSlug)) return {};
  const doc = getDoc(packageSlug, "index");
  if (!doc) return {};
  return docsPageMetadata({
    locale,
    packageSlug,
    docSlug: "index",
    title: doc.title,
    description: doc.description,
  });
}

export default async function DocsPackageIndexPage({ params }: PageProps) {
  const { locale, package: packageSlug } = await params;
  if (!isDocPackageSlug(packageSlug)) notFound();

  const doc = getDoc(packageSlug, "index");
  if (!doc) notFound();

  const pkg = getPackage(packageSlug)!;

  return (
    <DocsPackageIndex
      locale={locale as AppLocale}
      packageSlug={packageSlug}
      title={doc.title}
      description={doc.description}
      content={doc.content}
      pages={listDocsInNavOrder(packageSlug)}
      nav={pkg.nav}
    />
  );
}