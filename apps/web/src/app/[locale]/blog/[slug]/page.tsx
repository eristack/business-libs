import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/markdown";
import { BlogPostFooter } from "@/components/blog/blog-post-footer";
import {
  BlogPostTocAside,
  BlogPostTocMobile,
} from "@/components/blog/blog-post-toc";
import { BlogTagChip } from "@/components/blog/blog-tag-chip";
import {
  adjacentPosts,
  formatBlogDate,
  normalizePostMeta,
  normalizePosts,
  relatedPosts,
} from "@/components/blog/blog-utils";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { getBlogStore } from "@/lib/blog";
import { extractHeadings, readingMinutes } from "@/lib/blog/reading";
import { absoluteSiteUrl, localizedMetadata, localePath } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";
import type { AppLocale } from "@/i18n/routing";

export const revalidate = 3600;

type PageProps = {
  params: Promise<{ locale: string; slug: string }>;
};

export async function generateStaticParams() {
  const store = getBlogStore();
  return store.slugs();
}

export async function generateMetadata({ params }: PageProps) {
  const { locale, slug } = await params;
  const store = getBlogStore();
  const post = await store.get(locale, slug);
  if (!post) return {};
  const base = localizedMetadata({
    locale,
    path: `blog/${slug}`,
    title: post.title,
    description: post.description,
    type: "article",
  });
  return {
    ...base,
    openGraph: {
      ...base.openGraph,
      type: "article",
      publishedTime: post.date,
      authors: [post.author],
    },
    twitter: {
      ...base.twitter,
      card: "summary_large_image",
    },
  };
}

export default async function BlogPostPage({ params }: PageProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("blog");
  const store = getBlogStore();
  const raw = await store.get(locale, slug);
  if (!raw) notFound();
  const post = normalizePostMeta(raw);

  const allPosts = normalizePosts(await store.list(locale));
  const { previous, next } = adjacentPosts(allPosts, slug);
  const related = relatedPosts(allPosts, post);
  const minutes = readingMinutes(post.content);
  const headings = extractHeadings(post.content);

  const canonicalPath = localePath(locale, `blog/${slug}`);
  const articleUrl = absoluteSiteUrl(canonicalPath);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    author: {
      "@type": "Person",
      name: post.author,
    },
    url: articleUrl,
    mainEntityOfPage: articleUrl,
    publisher: {
      "@type": "Organization",
      name: siteConfig.name,
      url: siteConfig.url,
    },
  };

  return (
    <article className="py-12 lg:py-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Container>
        <div className="blog-post-layout">
          <div className="min-w-0">
            <header className="blog-post-main">
              <nav className="blog-breadcrumb" aria-label={t("breadcrumbLabel")}>
                <Link href="/blog">{t("breadcrumbBlog")}</Link>
                <span aria-hidden>/</span>
                <span className="min-w-0 text-foreground">{post.title}</span>
              </nav>
              <h1 className="type-display-l text-foreground">{post.title}</h1>
              <p className="mt-5 text-lg leading-[1.55] text-muted">{post.description}</p>
              <div className="mt-5 blog-post-meta">
                <time dateTime={post.date}>{formatBlogDate(post.date, locale)}</time>
                <span className="blog-post-meta__sep" aria-hidden>
                  ·
                </span>
                <span>{t("minRead", { minutes })}</span>
                <span className="blog-post-meta__sep" aria-hidden>
                  ·
                </span>
                <span>{post.author}</span>
              </div>
              {(post.fallback || post.tags.length > 0) && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {post.fallback ? <Badge>{t("englishOnly")}</Badge> : null}
                  {post.tags.map((tag) => (
                    <BlogTagChip key={tag} tag={tag} />
                  ))}
                </div>
              )}
            </header>

            <div className="blog-post-main mt-6">
              <BlogPostTocMobile headings={headings} />
            </div>

            <div className="blog-post-main mt-10 min-w-0">
              <Markdown
                content={post.content}
                locale={locale as AppLocale}
                variant="blog"
              />
            </div>

            <div className="blog-post-main">
              <BlogPostFooter
                url={articleUrl}
                previous={previous}
                next={next}
                related={related}
              />
            </div>
          </div>

          <BlogPostTocAside headings={headings} />
        </div>
      </Container>
    </article>
  );
}
