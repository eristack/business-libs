import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/markdown";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { getBlogStore } from "@/lib/blog";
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
      publishedTime: post.date,
      authors: [post.author],
    },
  };
}

export default async function BlogPostPage({ params }: PageProps) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("blog");
  const store = getBlogStore();
  const post = await store.get(locale, slug);
  if (!post) notFound();

  const canonicalPath = localePath(locale, `blog/${slug}`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    author: {
      "@type": "Person",
      name: post.author,
    },
    url: absoluteSiteUrl(canonicalPath),
    publisher: {
      "@type": "Organization",
      name: siteConfig.name,
      url: siteConfig.url,
    },
  };

  const primaryTag = post.tags[0];

  return (
    <article className="py-12 lg:py-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Container className="max-w-[68ch]">
        {primaryTag ? (
          <p className="section-eyebrow">{primaryTag}</p>
        ) : null}
        <h1 className="type-display-xl mt-4 text-foreground">{post.title}</h1>
        <p className="mt-5 text-lg leading-[1.55] text-muted">{post.description}</p>
        <p className="type-data mt-5 text-muted">
          <time dateTime={post.date}>{formatDate(post.date, locale)}</time>
          <span aria-hidden> / </span>
          <span>{post.author}</span>
        </p>
        {(post.fallback || post.tags.length > 1) && (
          <div className="mt-4 flex flex-wrap gap-2">
            {post.fallback ? <Badge>{t("englishOnly")}</Badge> : null}
            {post.tags.slice(1).map((tag) => (
              <Badge key={tag} variant="outline">
                {tag}
              </Badge>
            ))}
          </div>
        )}
        <div className="mt-12">
          <Markdown content={post.content} locale={locale as AppLocale} />
        </div>
        <hr className="mt-12 border-0 border-t border-border" role="presentation" />
        <p className="mt-6">
          <Link
            href="/blog"
            className="type-data text-[var(--brand-primary)] hover:underline"
          >
            ← {t("backToBlog")}
          </Link>
        </p>
      </Container>
    </article>
  );
}

function formatDate(value: string, locale: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(value));
}