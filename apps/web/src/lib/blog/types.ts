export type BlogPostMeta = {
  slug: string;
  locale: string;
  title: string;
  description: string;
  date: string;
  author: string;
  tags: string[];
  href: string;
  fallback: boolean;
};

export type BlogPost = BlogPostMeta & {
  content: string;
};

export interface BlogStore {
  list(locale: string): Promise<BlogPostMeta[]>;
  get(locale: string, slug: string): Promise<BlogPost | null>;
  slugs(): Promise<{ locale: string; slug: string }[]>;
}