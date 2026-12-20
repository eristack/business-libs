import { notFound } from "next/navigation";
import { DocsArticle } from "@/components/docs/docs-article";
import {
  allDocStaticParams,
  docSlugFromPathSegments,
  getDoc,
  isDocPackageSlug,
  listDocs,
} from "@/lib/docs";
import { docsPageMetadata } from "@/lib/seo";

type PageProps = {
  params: Promise<{ locale: string; package: string; slug: string[] }>;
};

export function generateStaticParams() {
  return allDocStaticParams();
}

export async function generateMetadata({ params }: PageProps) {
  const { locale, package: packageSlug, slug: slugSegments } = await params;
  if (!isDocPackageSlug(packageSlug)) return {};
  const docSlug = docSlugFromPathSegments(slugSegments);
  const doc = getDoc(packageSlug, docSlug);
  if (!doc) return {};
  return docsPageMetadata({
    locale,
    packageSlug,
    docSlug,
    title: doc.title,
    description: doc.description,
  });
}

export default async function DocsSlugPage({ params }: PageProps) {
  const { package: packageSlug, slug: slugSegments } = await params;
  if (!isDocPackageSlug(packageSlug)) notFound();

  const docSlug = docSlugFromPathSegments(slugSegments);
  const doc = getDoc(packageSlug, docSlug);
  if (!doc) notFound();

  return (
    <DocsArticle
      packageSlug={packageSlug}
      title={doc.title}
      description={doc.description}
      slug={doc.slug}
      content={doc.content}
      pages={listDocs(packageSlug)}
    />
  );
}