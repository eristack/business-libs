import type { SqlRunner } from "./db";
import { postStatus, type AdminBlogRow, type PostStatus } from "./blog-admin";

export type BlogListSort = "updated" | "published" | "title" | "views";
export type BlogListStatus = "all" | PostStatus;

export type BlogListRow = AdminBlogRow & {
  status: PostStatus;
  views_30d: number;
  translation_id: string | null;
  translation_locale: string | null;
};

export type BlogListCounts = Record<BlogListStatus, number>;

function rowToAdmin(row: Record<string, unknown>): AdminBlogRow {
  return {
    id: String(row.id),
    slug: String(row.slug),
    locale: String(row.locale),
    title: String(row.title),
    description: String(row.description),
    body_md: String(row.body_md),
    author: String(row.author),
    tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
    published_at: row.published_at ? new Date(String(row.published_at)) : null,
    created_at: new Date(String(row.created_at)),
    updated_at: new Date(String(row.updated_at)),
  };
}

function num(row: Record<string, unknown>, key: string): number {
  const v = row[key];
  return typeof v === "number" ? v : Number(v ?? 0);
}

export async function listBlogPostsFiltered(
  sql: SqlRunner,
  opts: {
    status: BlogListStatus;
    q?: string;
    locale?: string;
    sort: BlogListSort;
    sortDir: "asc" | "desc";
    now?: Date;
  },
): Promise<{ rows: BlogListRow[]; counts: BlogListCounts }> {
  const now = opts.now ?? new Date();
  const params: unknown[] = [];
  const where: string[] = ["TRUE"];

  if (opts.locale === "en" || opts.locale === "id") {
    params.push(opts.locale);
    where.push(`locale = $${params.length}`);
  }

  if (opts.q?.trim()) {
    params.push(`%${opts.q.trim()}%`);
    where.push(`(title ILIKE $${params.length} OR slug ILIKE $${params.length})`);
  }

  const whereSql = where.join(" AND ");

  const allRows = await sql.query(
    `SELECT id, slug, locale, title, description, body_md, author, tags,
            published_at, created_at, updated_at
     FROM blog_posts WHERE ${whereSql}`,
    params,
  );

  const counts: BlogListCounts = { all: 0, draft: 0, published: 0, scheduled: 0 };
  const base: AdminBlogRow[] = [];
  for (const r of allRows) {
    const post = rowToAdmin(r);
    const st = postStatus(post.published_at, now);
    counts.all += 1;
    counts[st] += 1;
    base.push(post);
  }

  let filtered = base;
  if (opts.status !== "all") {
    filtered = base.filter((p) => postStatus(p.published_at, now) === opts.status);
  }

  const start30 = new Date();
  start30.setUTCHours(0, 0, 0, 0);
  start30.setUTCDate(start30.getUTCDate() - 29);
  const startStr = start30.toISOString().slice(0, 10);

  const paths = filtered.map((p) => `/${p.locale}/blog/${p.slug}`);
  let viewsMap = new Map<string, number>();
  if (paths.length > 0) {
    const vrows = await sql.query(
      `SELECT path, COUNT(*)::int AS views
       FROM page_views
       WHERE day >= $1::date AND path = ANY($2::text[])
       GROUP BY path`,
      [startStr, paths],
    );
    viewsMap = new Map(vrows.map((r) => [String(r.path), num(r, "views")]));
  }

  const slugIndex = new Map<string, AdminBlogRow>();
  for (const p of base) {
    slugIndex.set(`${p.slug}:${p.locale}`, p);
  }

  const rows: BlogListRow[] = filtered.map((post) => {
    const otherLocale = post.locale === "en" ? "id" : "en";
    const trans = slugIndex.get(`${post.slug}:${otherLocale}`);
    const path = `/${post.locale}/blog/${post.slug}`;
    return {
      ...post,
      status: postStatus(post.published_at, now),
      views_30d: viewsMap.get(path) ?? 0,
      translation_id: trans?.id ?? null,
      translation_locale: trans ? otherLocale : null,
    };
  });

  const dir = opts.sortDir === "asc" ? 1 : -1;
  rows.sort((a, b) => {
    switch (opts.sort) {
      case "title":
        return dir * a.title.localeCompare(b.title);
      case "published": {
        const ta = a.published_at?.getTime() ?? 0;
        const tb = b.published_at?.getTime() ?? 0;
        return dir * (ta - tb);
      }
      case "views":
        return dir * (a.views_30d - b.views_30d);
      default:
        return dir * (a.updated_at.getTime() - b.updated_at.getTime());
    }
  });

  return { rows, counts };
}

export async function checkSlugAvailable(
  sql: SqlRunner,
  locale: string,
  slug: string,
  excludeId?: string,
): Promise<boolean> {
  const params: unknown[] = [locale, slug];
  let sqlText = `SELECT id FROM blog_posts WHERE locale = $1 AND slug = $2`;
  if (excludeId) {
    params.push(excludeId);
    sqlText += ` AND id <> $${params.length}::uuid`;
  }
  sqlText += ` LIMIT 1`;
  const rows = await sql.query(sqlText, params);
  return rows.length === 0;
}

export async function duplicateBlogPost(
  sql: SqlRunner,
  id: string,
): Promise<string | null> {
  const rows = await sql.query(
    `INSERT INTO blog_posts (slug, locale, title, description, body_md, author, tags, published_at)
     SELECT slug || '-copy', locale, title || ' (copy)', description, body_md, author, tags, NULL
     FROM blog_posts WHERE id = $1::uuid
     RETURNING id`,
    [id],
  );
  const newId = rows[0]?.id;
  if (!newId) return null;
  const clash = await sql.query(
    `SELECT id FROM blog_posts WHERE locale = (SELECT locale FROM blog_posts WHERE id = $1::uuid)
     AND slug LIKE '%-copy' AND id <> $1::uuid`,
    [String(newId)],
  );
  if (clash.length > 1) {
    await sql.query(
      `UPDATE blog_posts SET slug = slug || '-' || substr(id::text, 1, 8)
       WHERE id = $1::uuid`,
      [String(newId)],
    );
  }
  return String(newId);
}

export async function listTagSuggestions(
  sql: SqlRunner,
  prefix: string,
  limit = 12,
): Promise<{ tag: string; count: number }[]> {
  const p = prefix.trim().toLowerCase();
  const rows = await sql.query(
    `SELECT t.tag, COUNT(*)::int AS count
     FROM blog_posts bp, unnest(bp.tags) AS t(tag)
     WHERE ($1 = '' OR t.tag ILIKE $1 || '%')
     GROUP BY t.tag
     ORDER BY count DESC, t.tag ASC
     LIMIT $2`,
    [p, limit],
  );
  return rows.map((r) => ({ tag: String(r.tag), count: num(r, "count") }));
}