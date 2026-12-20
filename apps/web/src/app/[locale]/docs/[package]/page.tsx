import { notFound } from "next/navigation";
import { DocsArticle } from "@/components/docs/docs-article";
import type { AppLocale } from "@/i18n/routing";
import { getDoc, isDocPackageSlug, listDocs } from "@/lib/docs";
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

  return (
    <DocsArticle
      locale={locale as AppLocale}
      packageSlug={packageSlug}
      title={doc.title}
      description={doc.description}
      slug={doc.slug}
      content={doc.content}
      pages={listDocs(packageSlug)}
    />
  );
}
