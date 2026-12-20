import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { BlogPostMeta } from "@/lib/blog";

type BlogPostListProps = {
  posts: BlogPostMeta[];
  locale: string;
};

export async function BlogPostList({ posts, locale }: BlogPostListProps) {
  const t = await getTranslations("blog");

  if (posts.length === 0) {
    return <p className="text-muted">{t("empty")}</p>;
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {posts.map((post) => (
        <li key={`${post.locale}-${post.slug}`}>
          <Link href={post.href} className="block h-full no-underline">
            <Card className="flex h-full flex-col transition-colors hover:border-[var(--brand-primary-action)]/40">
              <CardHeader className="gap-2 p-5 pb-0">
                <time dateTime={post.date} className="type-data text-muted">
                  {formatDate(post.date, locale)}
                </time>
                <CardTitle className="text-lg text-foreground">{post.title}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col p-5 pt-2">
                <p className="text-[15px] leading-relaxed text-muted">{post.description}</p>
                <div className="mt-auto flex flex-wrap gap-2 pt-4">
                  {post.fallback ? <Badge>{t("englishOnly")}</Badge> : null}
                  {post.tags.map((tag) => (
                    <Badge key={tag} variant="outline">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          </Link>
        </li>
      ))}
    </ul>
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