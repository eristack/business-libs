import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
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
    <ul className="divide-y divide-border">
      {posts.map((post) => (
        <li key={`${post.locale}-${post.slug}`}>
          <article className="group grid grid-cols-1 gap-3 py-6 sm:grid-cols-12 sm:gap-6 sm:py-7">
            <time
              dateTime={post.date}
              className="type-data text-muted sm:col-span-3"
            >
              {formatDate(post.date, locale)}
            </time>
            <div className="sm:col-span-7">
              <h2 className="type-display-m text-[2rem] leading-[1.1]">
                <Link
                  href={post.href}
                  className="text-foreground transition-colors duration-120 group-hover:underline"
                >
                  {post.title}
                </Link>
              </h2>
              <p className="mt-2 text-base leading-relaxed text-muted">
                {post.description}
              </p>
            </div>
            <div className="flex flex-wrap items-start gap-2 sm:col-span-2 sm:justify-end">
              {post.fallback ? (
                <Badge>{t("englishOnly")}</Badge>
              ) : null}
              {post.tags.map((tag) => (
                <Badge key={tag} variant="outline">
                  {tag}
                </Badge>
              ))}
            </div>
          </article>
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