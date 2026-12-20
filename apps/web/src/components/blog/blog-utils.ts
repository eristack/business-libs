import type { BlogPostMeta } from "@/lib/blog";
import { parseTags } from "@/lib/blog/tags";

export function normalizePostMeta<T extends BlogPostMeta>(post: T): T {
  return { ...post, tags: parseTags(post.tags) };
}

export function normalizePosts(posts: BlogPostMeta[]): BlogPostMeta[] {
  return posts.map(normalizePostMeta);
}

export type TagCount = { tag: string; count: number };

export function collectTagCounts(posts: BlogPostMeta[]): TagCount[] {
  const counts = new Map<string, number>();
  for (const post of posts) {
    for (const tag of post.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([tag, count]) => ({ tag, count }));
}

export function filterPostsByTag(
  posts: BlogPostMeta[],
  activeTag: string | undefined,
): BlogPostMeta[] {
  if (!activeTag) return posts;
  return posts.filter((post) => post.tags.includes(activeTag));
}

export function adjacentPosts(
  posts: BlogPostMeta[],
  slug: string,
): { previous: BlogPostMeta | null; next: BlogPostMeta | null } {
  const index = posts.findIndex((post) => post.slug === slug);
  if (index === -1) return { previous: null, next: null };
  return {
    previous: index < posts.length - 1 ? posts[index + 1]! : null,
    next: index > 0 ? posts[index - 1]! : null,
  };
}

export function relatedPosts(
  posts: BlogPostMeta[],
  current: BlogPostMeta,
  limit = 3,
): BlogPostMeta[] {
  const tagSet = new Set(current.tags);
  const scored = posts
    .filter((post) => post.slug !== current.slug)
    .map((post) => {
      const overlap = post.tags.filter((tag) => tagSet.has(tag)).length;
      return { post, overlap };
    })
  .filter((entry) => entry.overlap > 0)
    .sort(
      (a, b) =>
        b.overlap - a.overlap ||
        (a.post.date < b.post.date ? 1 : a.post.date > b.post.date ? -1 : 0),
    );

  if (scored.length >= limit) {
    return scored.slice(0, limit).map((entry) => entry.post);
  }

  const picked = new Set(scored.map((entry) => entry.post.slug));
  const fallback = posts.filter(
    (post) => post.slug !== current.slug && !picked.has(post.slug),
  );

  return [...scored.map((entry) => entry.post), ...fallback].slice(0, limit);
}

export function formatBlogDate(value: string, locale: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat(locale === "id" ? "id-ID" : "en", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(value));
}