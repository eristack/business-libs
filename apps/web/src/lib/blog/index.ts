import { createDbStore } from "./db-store";
import { createMarkdownStore } from "./markdown-store";
import type { BlogPostMeta, BlogStore } from "./types";

let memoized: BlogStore | null = null;

function pairKey(locale: string, slug: string): string {
  return `${locale}:${slug}`;
}

function sortNewestFirst(posts: BlogPostMeta[]): BlogPostMeta[] {
  return [...posts].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

function withMarkdownOverlay(db: BlogStore, md: BlogStore): BlogStore {
  return {
    async list(locale) {
      let dbPosts: BlogPostMeta[] = [];
      try {
        dbPosts = await db.list(locale);
      } catch (error) {
        console.error("Blog DB list failed; using markdown store.", error);
        return md.list(locale);
      }

      const mdPosts = await md.list(locale);
      const dbSlugs = new Set(dbPosts.map((post) => post.slug));
      const fromMarkdown = mdPosts.filter((post) => !dbSlugs.has(post.slug));
      return sortNewestFirst([...dbPosts, ...fromMarkdown]);
    },

    async get(locale, slug) {
      try {
        const fromDb = await db.get(locale, slug);
        if (fromDb) return fromDb;
      } catch (error) {
        console.error("Blog DB get failed; using markdown store.", error);
        return md.get(locale, slug);
      }
      return md.get(locale, slug);
    },

    async slugs() {
      let dbPairs: { locale: string; slug: string }[] = [];
      try {
        dbPairs = await db.slugs();
      } catch (error) {
        console.error("Blog DB slugs failed; using markdown store.", error);
        return md.slugs();
      }

      const mdPairs = await md.slugs();
      const seen = new Map<string, { locale: string; slug: string }>();
      for (const pair of [...dbPairs, ...mdPairs]) {
        seen.set(pairKey(pair.locale, pair.slug), pair);
      }
      return [...seen.values()];
    },
  };
}

export function getBlogStore(): BlogStore {
  if (memoized) return memoized;

  const markdown = createMarkdownStore();
  const databaseUrl = process.env.DATABASE_URL;

  if (databaseUrl) {
    memoized = withMarkdownOverlay(createDbStore(databaseUrl), markdown);
  } else {
    memoized = markdown;
  }

  return memoized;
}

export type { BlogPost, BlogPostMeta, BlogStore } from "./types";