import { getTranslations } from "next-intl/server";
import { BlogCopyLinkButton } from "@/components/blog/blog-copy-link";
import type { BlogPostMeta } from "@/lib/blog";
import { Link } from "@/i18n/navigation";

type BlogPostFooterProps = {
  url: string;
  previous: BlogPostMeta | null;
  next: BlogPostMeta | null;
  related: BlogPostMeta[];
};

export async function BlogPostFooter({
  url,
  previous,
  next,
  related,
}: BlogPostFooterProps) {
  const t = await getTranslations("blog");

  return (
    <footer className="blog-post-footer">
      <BlogCopyLinkButton url={url} />

      {(previous || next) && (
        <nav className="blog-post-nav" aria-label={t("postNavLabel")}>
          {previous ? (
            <Link
              href={previous.href}
              className="rounded-2xl border border-border bg-surface p-4 no-underline transition-colors hover:border-[color-mix(in_srgb,var(--brand-primary-action)_40%,var(--border))]"
            >
              <span className="block text-xs font-medium text-muted">
                {t("previousPost")}
              </span>
              <span className="mt-1 block text-sm font-medium text-foreground">
                {previous.title}
              </span>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link
              href={next.href}
              className="rounded-2xl border border-border bg-surface p-4 text-right no-underline transition-colors hover:border-[color-mix(in_srgb,var(--brand-primary-action)_40%,var(--border))]"
            >
              <span className="block text-xs font-medium text-muted">
                {t("nextPost")}
              </span>
              <span className="mt-1 block text-sm font-medium text-foreground">
                {next.title}
              </span>
            </Link>
          ) : null}
        </nav>
      )}

      {related.length > 0 ? (
        <section>
          <h2 className="blog-related__title">{t("relatedPosts")}</h2>
          <ul className="blog-related__list">
            {related.map((post) => (
              <li key={post.slug}>
                <Link href={post.href} className="blog-related__link">
                  {post.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </footer>
  );
}