import type { AnalyticsRangeDays } from "./analytics";
import type { SqlRunner } from "./db";
import { trendPercent } from "./trends";

function rangeStart(days: AnalyticsRangeDays): string {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - (days - 1));
  return d.toISOString().slice(0, 10);
}

function prevRangeStart(days: AnalyticsRangeDays): string {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - (days * 2 - 1));
  return d.toISOString().slice(0, 10);
}

function num(row: Record<string, unknown>, key: string): number {
  const v = row[key];
  return typeof v === "number" ? v : Number(v ?? 0);
}

function str(row: Record<string, unknown>, key: string): string {
  const v = row[key];
  return v == null ? "" : String(v);
}

const BLOG_POST_PATH = `^/(en|id)/blog/[^/]+$`;
const BLOG_INDEX_PATH = `^/(en|id)/blog$`;

export type BlogAnalyticsSummary = {
  totalViews: number;
  uniqueVisitors: number;
  avgPerPost: number;
  blogSharePct: number;
  indexViews: number;
  daily: { day: string; views: number; visitors: number }[];
  topPosts: {
    path: string;
    title: string;
    slug: string;
    locale: string;
    views: number;
    visitors: number;
    trendPct: number | null;
    topReferrer: string | null;
  }[];
  topTags: { tag: string; views: number }[];
  referrers: { referrer_host: string; views: number }[];
  countries: { country: string; views: number }[];
  locales: { locale: string; views: number }[];
};

export async function fetchBlogAnalytics(
  sql: SqlRunner,
  days: AnalyticsRangeDays,
): Promise<BlogAnalyticsSummary> {
  const start = rangeStart(days);
  const prevStart = prevRangeStart(days);

  const blogFilter = `path ~ $2`;
  const paramsBase = [start, BLOG_POST_PATH];

  const totals = await sql.query(
    `SELECT COUNT(*)::int AS views, COUNT(DISTINCT visitor_hash)::int AS visitors
     FROM page_views WHERE day >= $1::date AND ${blogFilter}`,
    paramsBase,
  );

  const site = await sql.query(
    `SELECT COUNT(*)::int AS views FROM page_views WHERE day >= $1::date`,
    [start],
  );

  const indexViews = await sql.query(
    `SELECT COUNT(*)::int AS views FROM page_views
     WHERE day >= $1::date AND path ~ $2`,
    [start, BLOG_INDEX_PATH],
  );

  const postCount = await sql.query(
    `SELECT COUNT(*)::int AS n FROM blog_posts WHERE published_at IS NOT NULL AND published_at <= now()`,
  );

  const dailyRows = await sql.query(
    `SELECT day::text AS day, COUNT(*)::int AS views,
            COUNT(DISTINCT visitor_hash)::int AS visitors
     FROM page_views
     WHERE day >= $1::date AND ${blogFilter}
     GROUP BY day ORDER BY day`,
    paramsBase,
  );

  const currentPosts = await sql.query(
    `SELECT pv.path,
            COUNT(*)::int AS views,
            COUNT(DISTINCT pv.visitor_hash)::int AS visitors,
            (SELECT referrer_host FROM page_views pv2
             WHERE pv2.path = pv.path AND pv2.day >= $1::date AND pv2.referrer_host IS NOT NULL
             GROUP BY referrer_host ORDER BY COUNT(*) DESC LIMIT 1) AS top_referrer
     FROM page_views pv
     WHERE pv.day >= $1::date AND ${blogFilter}
     GROUP BY pv.path
     ORDER BY views DESC
     LIMIT 20`,
    paramsBase,
  );

  const prevByPath = await sql.query(
    `SELECT path, COUNT(*)::int AS views
     FROM page_views
     WHERE day >= $3::date AND day < $1::date AND path ~ $2
     GROUP BY path`,
    [start, BLOG_POST_PATH, prevStart],
  );
  const prevMap = new Map(prevByPath.map((r) => [str(r, "path"), num(r, "views")]));

  const postsMeta = await sql.query(
    `SELECT slug, locale, title FROM blog_posts`,
  );
  const metaByPath = new Map(
    postsMeta.map((r) => {
      const locale = str(r, "locale");
      const slug = str(r, "slug");
      return [`/${locale}/blog/${slug}`, r];
    }),
  );

  const topPosts = currentPosts.map((r) => {
    const path = str(r, "path");
    const meta = metaByPath.get(path);
    const views = num(r, "views");
    const prev = prevMap.get(path) ?? 0;
    return {
      path,
      title: meta ? str(meta, "title") : path,
      slug: meta ? str(meta, "slug") : "",
      locale: meta ? str(meta, "locale") : "",
      views,
      visitors: num(r, "visitors"),
      trendPct: trendPercent(views, prev),
      topReferrer: r.top_referrer ? str(r, "top_referrer") : null,
    };
  });

  const topTags = await sql.query(
    `SELECT t.tag, COUNT(*)::int AS views
     FROM page_views pv
     JOIN blog_posts bp ON pv.path = '/' || bp.locale || '/blog/' || bp.slug
     CROSS JOIN LATERAL unnest(bp.tags) AS t(tag)
     WHERE pv.day >= $1::date AND pv.path ~ $2
     GROUP BY t.tag
     ORDER BY views DESC
     LIMIT 15`,
    paramsBase,
  );

  const referrers = await sql.query(
    `SELECT referrer_host, COUNT(*)::int AS views
     FROM page_views
     WHERE day >= $1::date AND ${blogFilter} AND referrer_host IS NOT NULL
     GROUP BY referrer_host ORDER BY views DESC LIMIT 15`,
    paramsBase,
  );

  const countries = await sql.query(
    `SELECT country, COUNT(*)::int AS views
     FROM page_views
     WHERE day >= $1::date AND ${blogFilter} AND country IS NOT NULL
     GROUP BY country ORDER BY views DESC LIMIT 15`,
    paramsBase,
  );

  const locales = await sql.query(
    `SELECT locale, COUNT(*)::int AS views
     FROM page_views
     WHERE day >= $1::date AND ${blogFilter} AND locale IS NOT NULL
     GROUP BY locale ORDER BY views DESC`,
    paramsBase,
  );

  const totalViews = num(totals[0] ?? {}, "views");
  const uniqueVisitors = num(totals[0] ?? {}, "visitors");
  const siteViews = num(site[0] ?? {}, "views");
  const nPosts = Math.max(num(postCount[0] ?? {}, "n"), 1);

  return {
    totalViews,
    uniqueVisitors,
    avgPerPost: totalViews / nPosts,
    blogSharePct: siteViews > 0 ? (totalViews / siteViews) * 100 : 0,
    indexViews: num(indexViews[0] ?? {}, "views"),
    daily: dailyRows.map((r) => ({
      day: str(r, "day").slice(0, 10),
      views: num(r, "views"),
      visitors: num(r, "visitors"),
    })),
    topPosts,
    topTags: topTags.map((r) => ({ tag: str(r, "tag"), views: num(r, "views") })),
    referrers: referrers.map((r) => ({
      referrer_host: str(r, "referrer_host"),
      views: num(r, "views"),
    })),
    countries: countries.map((r) => ({
      country: str(r, "country"),
      views: num(r, "views"),
    })),
    locales: locales.map((r) => ({
      locale: str(r, "locale"),
      views: num(r, "views"),
    })),
  };
}

export type PostAnalytics = {
  views7: number;
  views30: number;
  views90: number;
  uniques7: number;
  uniques30: number;
  uniques90: number;
  daily30: { day: string; views: number }[];
  referrers: { referrer_host: string; views: number }[];
  countries: { country: string; views: number }[];
};

export function blogPostPath(locale: string, slug: string): string {
  return `/${locale}/blog/${slug}`;
}

export async function fetchPostAnalytics(
  sql: SqlRunner,
  locale: string,
  slug: string,
): Promise<PostAnalytics> {
  const path = blogPostPath(locale, slug);

  async function rangeStats(days: number) {
    const start = rangeStart(days as AnalyticsRangeDays);
    const rows = await sql.query(
      `SELECT COUNT(*)::int AS views, COUNT(DISTINCT visitor_hash)::int AS visitors
       FROM page_views WHERE path = $1 AND day >= $2::date`,
      [path, start],
    );
    return {
      views: num(rows[0] ?? {}, "views"),
      visitors: num(rows[0] ?? {}, "visitors"),
    };
  }

  const [s7, s30, s90] = await Promise.all([
    rangeStats(7),
    rangeStats(30),
    rangeStats(90),
  ]);

  const start30 = rangeStart(30);
  const daily = await sql.query(
    `SELECT day::text AS day, COUNT(*)::int AS views
     FROM page_views WHERE path = $1 AND day >= $2::date
     GROUP BY day ORDER BY day`,
    [path, start30],
  );

  const referrers = await sql.query(
    `SELECT referrer_host, COUNT(*)::int AS views
     FROM page_views
     WHERE path = $1 AND day >= $2::date AND referrer_host IS NOT NULL
     GROUP BY referrer_host ORDER BY views DESC LIMIT 5`,
    [path, start30],
  );

  const countries = await sql.query(
    `SELECT country, COUNT(*)::int AS views
     FROM page_views
     WHERE path = $1 AND day >= $2::date AND country IS NOT NULL
     GROUP BY country ORDER BY views DESC LIMIT 5`,
    [path, start30],
  );

  return {
    views7: s7.views,
    views30: s30.views,
    views90: s90.views,
    uniques7: s7.visitors,
    uniques30: s30.visitors,
    uniques90: s90.visitors,
    daily30: daily.map((r) => ({
      day: str(r, "day").slice(0, 10),
      views: num(r, "views"),
    })),
    referrers: referrers.map((r) => ({
      referrer_host: str(r, "referrer_host"),
      views: num(r, "views"),
    })),
    countries: countries.map((r) => ({
      country: str(r, "country"),
      views: num(r, "views"),
    })),
  };
}

export async function fetchPostsViews30d(
  sql: SqlRunner,
  paths: string[],
): Promise<Map<string, number>> {
  if (paths.length === 0) return new Map();
  const start = rangeStart(30);
  const rows = await sql.query(
    `SELECT path, COUNT(*)::int AS views
     FROM page_views
     WHERE day >= $1::date AND path = ANY($2::text[])
     GROUP BY path`,
    [start, paths],
  );
  return new Map(rows.map((r) => [str(r, "path"), num(r, "views")]));
}

export async function fetchDashboardTopPosts(
  sql: SqlRunner,
  days: AnalyticsRangeDays,
): Promise<{ title: string; path: string; views: number }[]> {
  const start = rangeStart(days);
  const rows = await sql.query(
    `SELECT pv.path, COUNT(*)::int AS views
     FROM page_views pv
     WHERE pv.day >= $1::date AND pv.path ~ $2
     GROUP BY pv.path ORDER BY views DESC LIMIT 5`,
    [start, BLOG_POST_PATH],
  );
  const meta = await sql.query(`SELECT slug, locale, title FROM blog_posts`);
  const byPath = new Map(
    meta.map((r) => [`/${str(r, "locale")}/blog/${str(r, "slug")}`, str(r, "title")]),
  );
  return rows.map((r) => ({
    path: str(r, "path"),
    title: byPath.get(str(r, "path")) ?? str(r, "path"),
    views: num(r, "views"),
  }));
}