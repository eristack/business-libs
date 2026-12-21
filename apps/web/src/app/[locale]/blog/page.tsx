import { getTranslations, setRequestLocale } from "next-intl/server";
import { BlogPostList } from "@/components/blog/blog-post-list";
import type { BlogPostListItem } from "@/components/blog/blog-post-list";
import { BlogTagBar } from "@/components/blog/blog-tag-bar";
import {
  collectTagCounts,
  filterPostsByTag,
  normalizePosts,
} from "@/components/blog/blog-utils";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/ui/page-header";
import { Section } from "@/components/ui/section";
import { getBlogStore } from "@/lib/blog";
import { readingMinutes } from "@/lib/blog/reading";
import { normalizeTag, tagLabel } from "@/lib/blog/tags";
import { localizedMetadata } from "@/lib/seo";

type BlogIndexPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ tag?: string }>;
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

async function withReadingTimes(
  locale: string,
  posts: ReturnType<typeof normalizePosts>,
): Promise<BlogPostListItem[]> {
  const store = getBlogStore();
  return Promise.all(
    posts.map(async (post) => {
      const full = await store.get(locale, post.slug);
      return {
        ...post,
        readingMinutes: readingMinutes(full?.content ?? post.description),
      };
    }),
  );
}

export default async function BlogIndexPage({
  params,
  searchParams,
}: BlogIndexPageProps) {
  const { locale } = await params;
  const { tag: tagParam } = await searchParams;
  setRequestLocale(locale);
  const t = await getTranslations("blog");
  const store = getBlogStore();
  const allPosts = normalizePosts(await store.list(locale));
  const tagCounts = collectTagCounts(allPosts);
  const knownTags = new Set(tagCounts.map((entry) => entry.tag));
  const activeTag = tagParam ? normalizeTag(tagParam) : undefined;
  const unknownTag = Boolean(activeTag && !knownTags.has(activeTag));
  const filtered = unknownTag
    ? []
    : filterPostsByTag(allPosts, activeTag);
  const posts = await withReadingTimes(locale, filtered);
  const featured = !unknownTag && posts.length > 0 ? posts[0]! : null;

  return (
    <>
      <PageHeader
        label={t("pageLabel")}
        title={t("title")}
        lede={t("subtitle")}
        size="xl"
        className="pt-12 lg:pt-16"
      />
      <Container className="-mt-4 pb-6">
        <p className="blog-index__count">{t("postCount", { count: allPosts.length })}</p>
        <BlogTagBar tags={tagCounts} activeTag={activeTag} />
      </Container>
      <Section>
        {unknownTag && activeTag ? (
          <BlogPostList
            posts={[]}
            locale={locale}
            activeTag={tagLabel(activeTag)}
            unknownTag
          />
        ) : (
          <BlogPostList
            posts={posts}
            locale={locale}
            featured={featured}
            activeTag={activeTag ? tagLabel(activeTag) : undefined}
          />
        )}
      </Section>
    </>
  );
}