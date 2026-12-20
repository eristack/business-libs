import type { SqlRunner } from "./db";

export type AdminBlogRow = {
  id: string;
  slug: string;
  locale: string;
  title: string;
  description: string;
  body_md: string;
  author: string;
  tags: string[];
  published_at: Date | null;
  created_at: Date;
  updated_at: Date;
};

function parseTags(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  return [];
}

function rowToAdmin(row: Record<string, unknown>): AdminBlogRow {
  return {
    id: String(row.id),
    slug: String(row.slug),
    locale: String(row.locale),
    title: String(row.title),
    description: String(row.description),
    body_md: String(row.body_md),
    author: String(row.author),
    tags: parseTags(row.tags),
    published_at: row.published_at ? new Date(String(row.published_at)) : null,
    created_at: new Date(String(row.created_at)),
    updated_at: new Date(String(row.updated_at)),
  };
}

export type PostStatus = "draft" | "published" | "scheduled";

export function postStatus(
  publishedAt: Date | null,
  now = new Date(),
): PostStatus {
  if (!publishedAt) return "draft";
  return publishedAt > now ? "scheduled" : "published";
}

export async function listAllBlogPosts(sql: SqlRunner): Promise<AdminBlogRow[]> {
  const rows = await sql.query(
    `SELECT id, slug, locale, title, description, body_md, author, tags,
            published_at, created_at, updated_at
     FROM blog_posts
     ORDER BY updated_at DESC`,
  );
  return rows.map(rowToAdmin);
}

export async function getBlogPostById(
  sql: SqlRunner,
  id: string,
): Promise<AdminBlogRow | null> {
  const rows = await sql.query(
    `SELECT id, slug, locale, title, description, body_md, author, tags,
            published_at, created_at, updated_at
     FROM blog_posts
     WHERE id = $1::uuid
     LIMIT 1`,
    [id],
  );
  const row = rows[0];
  return row ? rowToAdmin(row) : null;
}

export type UpsertBlogInput = {
  id?: string;
  slug: string;
  locale: string;
  title: string;
  description: string;
  bodyMd: string;
  author: string;
  tags: string[];
  publishedAt?: Date | null;
};

export type UpsertResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

export async function upsertBlogPost(
  sql: SqlRunner,
  input: UpsertBlogInput,
): Promise<UpsertResult> {
  try {
    if (input.id) {
      const sets = [
        "slug = $2",
        "locale = $3",
        "title = $4",
        "description = $5",
        "body_md = $6",
        "author = $7",
        "tags = $8",
        "updated_at = now()",
      ];
      const params: unknown[] = [
        input.id,
        input.slug,
        input.locale,
        input.title,
        input.description,
        input.bodyMd,
        input.author,
        input.tags,
      ];
      if (input.publishedAt !== undefined) {
        sets.push(`published_at = $${params.length + 1}`);
        params.push(input.publishedAt);
      }
      const rows = await sql.query(
        `UPDATE blog_posts SET ${sets.join(", ")}
         WHERE id = $1::uuid
         RETURNING id`,
        params,
      );
      if (!rows[0]) return { ok: false, error: "Post not found." };
      return { ok: true, id: String(rows[0].id) };
    }

    const rows = await sql.query(
      `INSERT INTO blog_posts (slug, locale, title, description, body_md, author, tags, published_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [
        input.slug,
        input.locale,
        input.title,
        input.description,
        input.bodyMd,
        input.author,
        input.tags,
        input.publishedAt,
      ],
    );
    return { ok: true, id: String(rows[0]?.id ?? "") };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes("blog_posts_locale_slug_idx") || message.includes("duplicate")) {
      return {
        ok: false,
        error: "A post with this locale and slug already exists.",
      };
    }
    throw err;
  }
}

export async function publishBlogPost(
  sql: SqlRunner,
  id: string,
): Promise<boolean> {
  const rows = await sql.query(
    `UPDATE blog_posts SET
       published_at = COALESCE(published_at, now()),
       updated_at = now()
     WHERE id = $1::uuid
     RETURNING id`,
    [id],
  );
  return Boolean(rows[0]);
}

export async function unpublishBlogPost(
  sql: SqlRunner,
  id: string,
): Promise<boolean> {
  const rows = await sql.query(
    `UPDATE blog_posts SET published_at = NULL, updated_at = now()
     WHERE id = $1::uuid
     RETURNING id`,
    [id],
  );
  return Boolean(rows[0]);
}

export async function deleteBlogPost(sql: SqlRunner, id: string): Promise<boolean> {
  const rows = await sql.query(
    `DELETE FROM blog_posts WHERE id = $1::uuid RETURNING id`,
    [id],
  );
  return Boolean(rows[0]);
}