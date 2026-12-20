import { getTranslations } from "next-intl/server";
import type { TagCount } from "@/components/blog/blog-utils";
import { BlogTagPill } from "@/components/blog/blog-tag-pill";
import { Link } from "@/i18n/navigation";

type BlogTagBarProps = {
  tags: TagCount[];
  activeTag?: string;
};

export async function BlogTagBar({ tags, activeTag }: BlogTagBarProps) {
  const t = await getTranslations("blog");
  if (tags.length === 0) return null;

  return (
    <nav className="blog-tag-bar" aria-label={t("tagFilterLabel")}>
      <Link
        href="/blog"
        className="blog-tag-pill"
        data-active={!activeTag ? "true" : undefined}
        aria-current={!activeTag ? "true" : undefined}
      >
        {t("allTags")}
      </Link>
      {tags.map(({ tag, count }) => (
        <BlogTagPill
          key={tag}
          tag={tag}
          count={count}
          active={activeTag === tag}
        />
      ))}
    </nav>
  );
}