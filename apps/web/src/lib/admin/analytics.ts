import type { SqlRunner } from "./db";

export type AnalyticsRangeDays = 7 | 30 | 90;

export async function insertPageView(
  sql: SqlRunner,
  row: {
    day: string;
    path: string;
    locale: string | null;
    referrerHost: string | null;
    country: string | null;
    device: string;
    visitorHash: string;
  },
): Promise<void> {
  await sql.query(
    `INSERT INTO page_views (day, path, locale, referrer_host, country, device, visitor_hash)
     VALUES ($1::date, $2, $3, $4, $5, $6, $7)`,
    [
      row.day,
      row.path,
      row.locale,
      row.referrerHost,
      row.country,
      row.device,
      row.visitorHash,
    ],
  );
}

function rangeStart(days: AnalyticsRangeDays): string {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - (days - 1));
  return d.toISOString().slice(0, 10);
}

export type DashboardStats = {
  totalViews: number;
  uniqueVisitors: number;
  avgViewsPerVisitor: number;
  daily: { day: string; views: number; visitors: number }[];
  topPages: { path: string; views: number }[];
  topReferrers: { referrer_host: string; views: number }[];
  countries: { country: string; views: number }[];
  devices: { device: string; views: number }[];
  locales: { locale: string; views: number }[];
};

function num(row: Record<string, unknown>, key: string): number {
  const v = row[key];
  return typeof v === "number" ? v : Number(v ?? 0);
}

function str(row: Record<string, unknown>, key: string): string {
  const v = row[key];
  return v == null ? "" : String(v);
}

export async function fetchDashboardStats(
  sql: SqlRunner,
  days: AnalyticsRangeDays,
): Promise<DashboardStats> {
  const start = rangeStart(days);

  const totals = await sql.query(
    `SELECT
       COUNT(*)::int AS total_views,
       COUNT(DISTINCT visitor_hash)::int AS unique_visitors
     FROM page_views
     WHERE day >= $1::date`,
    [start],
  );
  const totalViews = num(totals[0] ?? {}, "total_views");
  const uniqueVisitors = num(totals[0] ?? {}, "unique_visitors");
  const avgViewsPerVisitor =
    uniqueVisitors > 0 ? totalViews / uniqueVisitors : 0;

  const dailyRows = await sql.query(
    `SELECT day::text AS day,
            COUNT(*)::int AS views,
            COUNT(DISTINCT visitor_hash)::int AS visitors
     FROM page_views
     WHERE day >= $1::date
     GROUP BY day
     ORDER BY day`,
    [start],
  );

  const topPages = await sql.query(
    `SELECT path, COUNT(*)::int AS views
     FROM page_views
     WHERE day >= $1::date
     GROUP BY path
     ORDER BY views DESC
     LIMIT 15`,
    [start],
  );

  const topReferrers = await sql.query(
    `SELECT referrer_host, COUNT(*)::int AS views
     FROM page_views
     WHERE day >= $1::date AND referrer_host IS NOT NULL
     GROUP BY referrer_host
     ORDER BY views DESC
     LIMIT 15`,
    [start],
  );

  const countries = await sql.query(
    `SELECT country, COUNT(*)::int AS views
     FROM page_views
     WHERE day >= $1::date AND country IS NOT NULL
     GROUP BY country
     ORDER BY views DESC
     LIMIT 15`,
    [start],
  );

  const devices = await sql.query(
    `SELECT device, COUNT(*)::int AS views
     FROM page_views
     WHERE day >= $1::date
     GROUP BY device
     ORDER BY views DESC`,
    [start],
  );

  const locales = await sql.query(
    `SELECT locale, COUNT(*)::int AS views
     FROM page_views
     WHERE day >= $1::date AND locale IS NOT NULL
     GROUP BY locale
     ORDER BY views DESC`,
    [start],
  );

  return {
    totalViews,
    uniqueVisitors,
    avgViewsPerVisitor,
    daily: dailyRows.map((r) => ({
      day: str(r, "day").slice(0, 10),
      views: num(r, "views"),
      visitors: num(r, "visitors"),
    })),
    topPages: topPages.map((r) => ({
      path: str(r, "path"),
      views: num(r, "views"),
    })),
    topReferrers: topReferrers.map((r) => ({
      referrer_host: str(r, "referrer_host"),
      views: num(r, "views"),
    })),
    countries: countries.map((r) => ({
      country: str(r, "country"),
      views: num(r, "views"),
    })),
    devices: devices.map((r) => ({
      device: str(r, "device"),
      views: num(r, "views"),
    })),
    locales: locales.map((r) => ({
      locale: str(r, "locale"),
      views: num(r, "views"),
    })),
  };
}