import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { getBlogStore } from "@/lib/blog";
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
  "/community",
  "/work-with-us",
  "/roadmap",
  "/agents",
  "/philosophy",
  "/docs",
  "/cli",
  "/blog",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries = staticPaths.flatMap((path) =>
    localizedEntries(path, {
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: path === "" ? 1 : 0.8,
    }),
  );

  const store = getBlogStore();
  const slugPairs = await store.slugs();
  const postEntries: MetadataRoute.Sitemap = await Promise.all(
    slugPairs.map(async ({ locale, slug }) => {
      const path = `blog/${slug}`;
      const post = await store.get(locale, slug);
      return {
        url: absoluteSiteUrl(localePath(locale, path)),
        alternates: { languages: languageAlternates(path) },
        changeFrequency: "monthly" as const,
        priority: 0.6,
        lastModified: post?.date ? new Date(post.date) : new Date(),
      };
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

  return [...staticEntries, ...postEntries, ...docEntries];
}