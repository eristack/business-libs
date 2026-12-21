import { and, eq, lte, isNotNull } from "drizzle-orm";
import type { NeonHttpDatabase } from "drizzle-orm/neon-http";
import { createDrizzle } from "@/lib/db/connect";
import { blogPosts } from "./schema";
import type { BlogPost, BlogPostMeta, BlogStore } from "./types";

function blogHref(slug: string): string {
  return `/blog/${slug}`;
}

function formatDateYmd(date: Date | null): string {
  if (!date) return "";
  return date.toISOString().slice(0, 10);
}

function rowToMeta(
  row: typeof blogPosts.$inferSelect,
  fallback: boolean,
): BlogPostMeta {
  return {
    slug: row.slug,
    locale: row.locale,
    title: row.title,
    description: row.description,
    date: formatDateYmd(row.publishedAt),
    author: row.author,
    tags: row.tags ?? [],
    href: blogHref(row.slug),
    fallback,
  };
}

function rowToPost(
  row: typeof blogPosts.$inferSelect,
  fallback: boolean,
): BlogPost {
  return {
    ...rowToMeta(row, fallback),
    content: row.bodyMd,
  };
}

function sortNewestFirst(posts: BlogPostMeta[]): BlogPostMeta[] {
  return [...posts].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

function publishedNow() {
  return new Date();
}

export function createDbStore(databaseUrl: string): BlogStore {
  // Local URLs use node-postgres, others Neon; both expose the same query builder API.
  const db = createDrizzle(databaseUrl, { blogPosts }) as unknown as NeonHttpDatabase<{
    blogPosts: typeof blogPosts;
  }>;

  async function publishedForLocale(locale: string) {
    const now = publishedNow();
    return db
      .select()
      .from(blogPosts)
      .where(
        and(
          eq(blogPosts.locale, locale),
          isNotNull(blogPosts.publishedAt),
          lte(blogPosts.publishedAt, now),
        ),
      );
  }

  return {
    async list(locale: string): Promise<BlogPostMeta[]> {
      if (locale === "en") {
        const rows = await publishedForLocale("en");
        return sortNewestFirst(rows.map((row) => rowToMeta(row, false)));
      }

      if (locale === "id") {
        const [idRows, enRows] = await Promise.all([
          publishedForLocale("id"),
          publishedForLocale("en"),
        ]);
        const idSlugs = new Set(idRows.map((r) => r.slug));
        const native = idRows.map((row) => rowToMeta(row, false));
        const fallbacks = enRows
          .filter((row) => !idSlugs.has(row.slug))
          .map((row) =>
            rowToMeta(
              { ...row, locale: "id" },
              true,
            ),
          );
        return sortNewestFirst([...native, ...fallbacks]);
      }

      return [];
    },

    async get(locale: string, slug: string): Promise<BlogPost | null> {
      const now = publishedNow();

      if (locale === "en") {
        const rows = await db
          .select()
          .from(blogPosts)
          .where(
            and(
              eq(blogPosts.locale, "en"),
              eq(blogPosts.slug, slug),
              isNotNull(blogPosts.publishedAt),
              lte(blogPosts.publishedAt, now),
            ),
          )
          .limit(1);
        const row = rows[0];
        return row ? rowToPost(row, false) : null;
      }

      if (locale === "id") {
        const idRows = await db
          .select()
          .from(blogPosts)
          .where(
            and(
              eq(blogPosts.locale, "id"),
              eq(blogPosts.slug, slug),
              isNotNull(blogPosts.publishedAt),
              lte(blogPosts.publishedAt, now),
            ),
          )
          .limit(1);
        const idRow = idRows[0];
        if (idRow) return rowToPost(idRow, false);

        const enRows = await db
          .select()
          .from(blogPosts)
          .where(
            and(
              eq(blogPosts.locale, "en"),
              eq(blogPosts.slug, slug),
              isNotNull(blogPosts.publishedAt),
              lte(blogPosts.publishedAt, now),
            ),
          )
          .limit(1);
        const enRow = enRows[0];
        return enRow
          ? rowToPost({ ...enRow, locale: "id" }, true)
          : null;
      }

      return null;
    },

    async slugs(): Promise<{ locale: string; slug: string }[]> {
      const now = publishedNow();
      const enRows = await db
        .select({ slug: blogPosts.slug })
        .from(blogPosts)
        .where(
          and(
            eq(blogPosts.locale, "en"),
            isNotNull(blogPosts.publishedAt),
            lte(blogPosts.publishedAt, now),
          ),
        );

      const pairs: { locale: string; slug: string }[] = [];
      for (const row of enRows) {
        pairs.push({ locale: "en", slug: row.slug });
        pairs.push({ locale: "id", slug: row.slug });
      }
      return pairs;
    },
  };
}