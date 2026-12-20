import { getBlogStore } from "@/lib/blog";
import { absoluteSiteUrl, localePath } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";

export async function GET() {
  const store = getBlogStore();
  const posts = await store.list("en");

  const items = posts
    .map((post) => {
      const link = absoluteSiteUrl(localePath("en", `blog/${post.slug}`));
      return `
    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${link}</link>
      <guid>${link}</guid>
      <pubDate>${post.date ? new Date(post.date).toUTCString() : new Date().toUTCString()}</pubDate>
      <description>${escapeXml(post.description)}</description>
    </item>`;
    })
    .join("");

  const channelLink = absoluteSiteUrl(localePath("en", "blog"));

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(siteConfig.name)} Blog</title>
    <link>${channelLink}</link>
    <description>${escapeXml(siteConfig.description)}</description>
    ${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
    },
  });
}

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}