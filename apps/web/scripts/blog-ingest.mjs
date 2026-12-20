import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { neon } from "@neondatabase/serverless";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const blogDir = path.join(root, "content/blog");

function parseFrontmatter(raw) {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    return { data: {}, content: raw };
  }
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf(":");
    if (idx === -1) continue;
    const key = trimmed.slice(0, idx).trim();
    let value = trimmed.slice(idx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    data[key] = value;
  }
  return { data, content: match[2] ?? "" };
}

function parseTags(raw) {
  if (!raw?.trim()) return [];
  return raw
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function listMarkdownPosts() {
  if (!fs.existsSync(blogDir)) return [];

  const posts = [];
  for (const file of fs.readdirSync(blogDir)) {
    let locale;
    let slug;
    if (file.endsWith(".id.md")) {
      locale = "id";
      slug = file.replace(/\.id\.md$/, "");
    } else if (file.endsWith(".md")) {
      locale = "en";
      slug = file.replace(/\.md$/, "");
    } else {
      continue;
    }

    const raw = fs.readFileSync(path.join(blogDir, file), "utf8");
    const { data, content } = parseFrontmatter(raw);
    const date = data.date?.trim();
    if (!date) {
      console.warn(`Skipping ${file}: missing date`);
      continue;
    }

    posts.push({
      locale,
      slug,
      title: data.title ?? slug,
      description: data.description ?? "",
      bodyMd: content,
      author: data.author ?? "Eristack",
      tags: parseTags(data.tags),
      publishedAt: `${date}T00:00:00.000Z`,
    });
  }
  return posts;
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error(
      "DATABASE_URL is not set. Export it (e.g. from Vercel/Neon) before running blog:ingest.",
    );
    process.exit(1);
  }

  const posts = listMarkdownPosts();
  const sql = neon(databaseUrl);

  let inserted = 0;
  let updated = 0;

  for (const post of posts) {
    const existing = await sql`
      SELECT id FROM blog_posts
      WHERE locale = ${post.locale} AND slug = ${post.slug}
      LIMIT 1
    `;

    if (existing.length > 0) {
      await sql`
        UPDATE blog_posts SET
          title = ${post.title},
          description = ${post.description},
          body_md = ${post.bodyMd},
          author = ${post.author},
          tags = ${post.tags},
          published_at = ${post.publishedAt}::timestamptz,
          updated_at = NOW()
        WHERE locale = ${post.locale} AND slug = ${post.slug}
      `;
      updated += 1;
    } else {
      await sql`
        INSERT INTO blog_posts (
          slug, locale, title, description, body_md, author, tags, published_at
        ) VALUES (
          ${post.slug},
          ${post.locale},
          ${post.title},
          ${post.description},
          ${post.bodyMd},
          ${post.author},
          ${post.tags},
          ${post.publishedAt}::timestamptz
        )
      `;
      inserted += 1;
    }
  }

  console.log(
    `Blog ingest complete: ${posts.length} file(s), ${inserted} inserted, ${updated} updated.`,
  );
}

main().catch((error) => {
  console.error("Blog ingest failed:", error);
  process.exit(1);
});