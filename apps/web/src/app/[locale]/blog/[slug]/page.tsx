import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/markdown";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Container } from "@/components/ui/container";
import { getBlogStore } from "@/lib/blog";
import { absoluteSiteUrl, localizedMetadata, localePath } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";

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

  return (
    <article className="py-16 sm:py-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Container className="max-w-3xl">
        <Link
          href="/blog"
          className="text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          ← {t("backToBlog")}
        </Link>
        <header className="mt-6">
          <time dateTime={post.date} className="text-sm text-muted-foreground">
            {formatDate(post.date, locale)} · {post.author}
          </time>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-foreground">
            {post.title}
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">{post.description}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {post.fallback ? (
              <Badge variant="secondary">{t("englishOnly")}</Badge>
            ) : null}
            {post.tags.map((tag) => (
              <Badge key={tag} variant="outline">
                {tag}
              </Badge>
            ))}
          </div>
        </header>
        <div className="mt-12">
          <Markdown content={post.content} />
        </div>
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