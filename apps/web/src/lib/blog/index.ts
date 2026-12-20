import { createDbStore } from "./db-store";
import { createMarkdownStore } from "./markdown-store";
import type { BlogStore } from "./types";

let memoized: BlogStore | null = null;

function withMarkdownFallback(db: BlogStore, md: BlogStore): BlogStore {
  return {
    async list(locale) {
      try {
        return await db.list(locale);
      } catch (error) {
        console.error("Blog DB list failed; using markdown store.", error);
        return md.list(locale);
      }
    },
    async get(locale, slug) {
      try {
        return await db.get(locale, slug);
      } catch (error) {
        console.error("Blog DB get failed; using markdown store.", error);
        return md.get(locale, slug);
      }
    },
    async slugs() {
      try {
        return await db.slugs();
      } catch (error) {
        console.error("Blog DB slugs failed; using markdown store.", error);
        return md.slugs();
      }
    },
  };
}

export function getBlogStore(): BlogStore {
  if (memoized) return memoized;

  const markdown = createMarkdownStore();
  const databaseUrl = process.env.DATABASE_URL;

  if (databaseUrl) {
    memoized = withMarkdownFallback(createDbStore(databaseUrl), markdown);
  } else {
    memoized = markdown;
  }

  return memoized;
}

export type { BlogPost, BlogPostMeta, BlogStore } from "./types";