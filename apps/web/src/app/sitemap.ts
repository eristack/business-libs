import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { listBlogPosts } from "@/lib/blog";
import { getDocPackages, listDocs } from "@/lib/docs";
import {
  absoluteSiteUrl,
  languageAlternates,
  localePath,
} from "@/lib/seo";

function localizedEntries(
  path: string,
  options: Omit<MetadataRoute.Sitemap[number], "url" | "alternates"> = {},
): MetadataRoute.Sitemap {
  return routing.locales.map((locale) => ({
    url: absoluteSiteUrl(localePath(locale, path)),
    alternates: { languages: languageAlternates(path) },
    ...options,
  }));
}

const staticPaths = [
  "",
  "/get-started",
  "/products",
  "/story",
  "/sponsor",
  "/support",
  "/docs",
  "/blog",
  "/roadmap",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const staticEntries = staticPaths.flatMap((path) =>
    localizedEntries(path, {
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: path === "" ? 1 : 0.8,
    }),
  );

  const posts = listBlogPosts().flatMap((post) =>
    localizedEntries(post.href, {
      lastModified: post.date ? new Date(post.date) : new Date(),
      changeFrequency: "monthly",
      priority: 0.6,
    }),
  );

  const docEntries = getDocPackages().flatMap((pkg) => {
    const paths = [
      `/docs/${pkg.slug}`,
      ...listDocs(pkg.slug).map((doc) => doc.href),
    ];
    return paths.flatMap((path) =>
      localizedEntries(path, {
        lastModified: new Date(),
        changeFrequency: "weekly",
        priority: 0.7,
      }),
    );
  });

  return [...staticEntries, ...posts, ...docEntries];
}