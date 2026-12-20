import fs from "node:fs";
import path from "node:path";
import { parseFrontmatter } from "@/lib/frontmatter";
import type { BlogPost, BlogPostMeta, BlogStore } from "./types";

const blogDir = path.join(process.cwd(), "content/blog");

function parseTags(raw: string | undefined): string[] {
  if (!raw?.trim()) return [];
  return raw
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function formatDateYmd(value: string | undefined): string {
  return value?.trim() ?? "";
}

function blogHref(slug: string): string {
  return `/blog/${slug}`;
}

function sortNewestFirst(posts: BlogPostMeta[]): BlogPostMeta[] {
  return [...posts].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

type FileEntry = { slug: string; locale: "en" | "id"; filePath: string };

function listBlogFiles(): FileEntry[] {
  if (!fs.existsSync(blogDir)) return [];

  const entries: FileEntry[] = [];
  for (const file of fs.readdirSync(blogDir)) {
    if (file.endsWith(".id.md")) {
      entries.push({
        slug: file.replace(/\.id\.md$/, ""),
        locale: "id",
        filePath: path.join(blogDir, file),
      });
    } else if (file.endsWith(".md")) {
      entries.push({
        slug: file.replace(/\.md$/, ""),
        locale: "en",
        filePath: path.join(blogDir, file),
      });
    }
  }
  return entries;
}

function readMeta(entry: FileEntry, fallback: boolean): BlogPostMeta {
  const raw = fs.readFileSync(entry.filePath, "utf8");
  const { data } = parseFrontmatter(raw);
  const slug = entry.slug;
  return {
    slug,
    locale: entry.locale,
    title: data.title ?? slug,
    description: data.description ?? "",
    date: formatDateYmd(data.date),
    author: data.author ?? "Eristack",
    tags: parseTags(data.tags),
    href: blogHref(slug),
    fallback,
  };
}

function readPost(entry: FileEntry, fallback: boolean): BlogPost {
  const raw = fs.readFileSync(entry.filePath, "utf8");
  const { data, content } = parseFrontmatter(raw);
  const slug = entry.slug;
  return {
    slug,
    locale: entry.locale,
    title: data.title ?? slug,
    description: data.description ?? "",
    date: formatDateYmd(data.date),
    author: data.author ?? "Eristack",
    tags: parseTags(data.tags),
    href: blogHref(slug),
    fallback,
    content,
  };
}

function enEntryBySlug(slug: string, files: FileEntry[]): FileEntry | undefined {
  return files.find((f) => f.locale === "en" && f.slug === slug);
}

function idEntryBySlug(slug: string, files: FileEntry[]): FileEntry | undefined {
  return files.find((f) => f.locale === "id" && f.slug === slug);
}

export function createMarkdownStore(): BlogStore {
  return {
    async list(locale: string): Promise<BlogPostMeta[]> {
      const files = listBlogFiles();
      const idSlugs = new Set(files.filter((f) => f.locale === "id").map((f) => f.slug));

      if (locale === "en") {
        const posts = files
          .filter((f) => f.locale === "en")
          .map((entry) => readMeta(entry, false));
        return sortNewestFirst(posts);
      }

      if (locale === "id") {
        const native = files
          .filter((f) => f.locale === "id")
          .map((entry) => readMeta(entry, false));
        const fallbacks = files
          .filter((f) => f.locale === "en" && !idSlugs.has(f.slug))
          .map((entry) => ({ ...readMeta(entry, true), locale: "id" }));
        return sortNewestFirst([...native, ...fallbacks]);
      }

      return [];
    },

    async get(locale: string, slug: string): Promise<BlogPost | null> {
      const files = listBlogFiles();

      if (locale === "en") {
        const entry = enEntryBySlug(slug, files);
        return entry ? readPost(entry, false) : null;
      }

      if (locale === "id") {
        const idEntry = idEntryBySlug(slug, files);
        if (idEntry) return readPost(idEntry, false);
        const enEntry = enEntryBySlug(slug, files);
        return enEntry ? { ...readPost(enEntry, true), locale: "id" } : null;
      }

      return null;
    },

    async slugs(): Promise<{ locale: string; slug: string }[]> {
      const files = listBlogFiles();
      const enSlugs = files.filter((f) => f.locale === "en").map((f) => f.slug);
      const pairs: { locale: string; slug: string }[] = enSlugs.map((slug) => ({
        locale: "en",
        slug,
      }));
      for (const slug of enSlugs) {
        pairs.push({ locale: "id", slug });
      }
      return pairs;
    },
  };
}