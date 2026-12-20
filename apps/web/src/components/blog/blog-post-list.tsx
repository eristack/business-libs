import { getTranslations } from "next-intl/server";
import { BlogTagChip } from "@/components/blog/blog-tag-chip";
import { formatBlogDate } from "@/components/blog/blog-utils";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { BlogPostMeta } from "@/lib/blog";

export type BlogPostListItem = BlogPostMeta & { readingMinutes: number };

type BlogPostListProps = {
  posts: BlogPostListItem[];
  locale: string;
  featured?: BlogPostListItem | null;
  activeTag?: string;
  unknownTag?: boolean;
};

export async function BlogPostList({
  posts,
  locale,
  featured,
  activeTag,
  unknownTag,
}: BlogPostListProps) {
  const t = await getTranslations("blog");
  const rest = featured
    ? posts.filter((post) => post.slug !== featured.slug)
    : posts;

  if (posts.length === 0 && !unknownTag) {
    return <p className="text-muted">{t("empty")}</p>;
  }

  if (unknownTag) {
    return (
      <div className="blog-empty-filter">
        <p>{t("filteredEmpty", { tag: activeTag ?? "" })}</p>
        <p className="mt-4">
          <Link href="/blog" className="text-[var(--accent-text)] hover:underline">
            {t("clearFilter")}
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {featured ? <FeaturedPost post={featured} locale={locale} /> : null}

      {rest.length > 0 ? (
        <ul className="grid min-w-0 gap-4 sm:grid-cols-2">
          {rest.map((post) => (
            <li key={`${post.locale}-${post.slug}`} className="min-w-0">
              <PostCard post={post} locale={locale} />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

async function FeaturedPost({
  post,
  locale,
}: {
  post: BlogPostListItem;
  locale: string;
}) {
  const t = await getTranslations("blog");

  return (
    <div className="blog-featured-card">
      <Link href={post.href} className="block no-underline">
        <time dateTime={post.date} className="type-data text-sm text-muted">
          {formatBlogDate(post.date, locale)}
        </time>
        <h2 className="mt-3 text-2xl font-semibold tracking-[-0.03em] text-foreground sm:text-3xl">
          {post.title}
        </h2>
        <p className="mt-3 text-base leading-relaxed text-muted">{post.description}</p>
        <p className="mt-4 blog-post-meta">
          <span>{t("minRead", { minutes: post.readingMinutes })}</span>
        </p>
      </Link>
      <div className="mt-4 flex flex-wrap gap-2">
        {post.fallback ? <Badge>{t("englishOnly")}</Badge> : null}
        {post.tags.map((tag) => (
          <BlogTagChip key={tag} tag={tag} />
        ))}
      </div>
    </div>
  );
}

async function PostCard({
  post,
  locale,
}: {
  post: BlogPostListItem;
  locale: string;
}) {
  const t = await getTranslations("blog");

  return (
    <Card className="flex h-full flex-col transition-colors hover:border-[var(--brand-primary-action)]/40">
      <Link href={post.href} className="block min-w-0 flex-1 no-underline">
        <CardHeader className="gap-2 p-5 pb-0">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
            <time dateTime={post.date} className="type-data">
              {formatBlogDate(post.date, locale)}
            </time>
            <span className="blog-post-meta__sep" aria-hidden>
              ·
            </span>
            <span>{t("minRead", { minutes: post.readingMinutes })}</span>
          </div>
          <CardTitle className="text-lg text-foreground">{post.title}</CardTitle>
        </CardHeader>
        <CardContent className="p-5 pt-2">
          <p className="text-[15px] leading-relaxed text-muted">{post.description}</p>
        </CardContent>
      </Link>
      <CardContent className="flex flex-wrap gap-2 px-5 pb-5 pt-0">
        {post.fallback ? <Badge>{t("englishOnly")}</Badge> : null}
        {post.tags.map((tag) => (
          <BlogTagChip key={tag} tag={tag} />
        ))}
      </CardContent>
    </Card>
  );
}