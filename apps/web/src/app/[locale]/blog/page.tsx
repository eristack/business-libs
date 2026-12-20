import { getTranslations, setRequestLocale } from "next-intl/server";
import { BlogPostList } from "@/components/blog/blog-post-list";
import { PageHeader } from "@/components/ui/page-header";
import { Section } from "@/components/ui/section";
import { getBlogStore } from "@/lib/blog";
import { localizedMetadata } from "@/lib/seo";

type BlogIndexPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: BlogIndexPageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "blog" });
  return localizedMetadata({
    locale,
    path: "blog",
    title: t("title"),
    description: t("subtitle"),
  });
}

export default async function BlogIndexPage({ params }: BlogIndexPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("blog");
  const store = getBlogStore();
  const posts = await store.list(locale);

  return (
    <>
      <PageHeader
        label={t("pageLabel")}
        title={t("title")}
        lede={t("subtitle")}
        size="xl"
        className="pt-12 lg:pt-16"
      />
      <Section strong={false}>
        <BlogPostList posts={posts} locale={locale} />
      </Section>
    </>
  );
}