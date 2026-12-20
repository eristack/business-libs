import Link from "next/link";
import { AdminLogin } from "@/components/admin/admin-login";
import { AdminBreadcrumbs } from "@/components/admin/admin-breadcrumbs";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminShell } from "@/components/admin/admin-shell";
import { DailyChart } from "@/components/admin/daily-chart";
import { fetchBlogAnalytics } from "@/lib/admin/blog-analytics";
import { formatTrend } from "@/lib/admin/trends";
import type { AnalyticsRangeDays } from "@/lib/admin/analytics";
import { getAdminConfig, hasDatabase } from "@/lib/admin/config";
import { readAdminSession } from "@/lib/admin/cookies";
import { getSqlRunner } from "@/lib/admin/db";
import { tagLabel } from "@/lib/blog/tags";

const RANGES: AnalyticsRangeDays[] = [7, 30, 90];

function parseRange(raw: string | undefined): AnalyticsRangeDays {
  const n = Number(raw);
  if (n === 7 || n === 30 || n === 90) return n;
  return 30;
}

export default async function BlogAnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const config = getAdminConfig();
  if (config.mode === "disabled") {
    return (
      <div className="flex min-h-dvh items-center justify-center p-4">
        <AdminLogin disabledMessage={config.message} />
      </div>
    );
  }

  const authed = await readAdminSession(config.sessionSecret);
  if (!authed) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-4">
        <AdminLogin />
      </div>
    );
  }

  const { range: rangeParam } = await searchParams;
  const range = parseRange(rangeParam);
  const sql = getSqlRunner();
  const stats =
    sql && hasDatabase() ? await fetchBlogAnalytics(sql, range) : null;

  return (
    <AdminShell topBar={<p className="text-sm font-medium">Blog analytics</p>}>
      <AdminPageHeader
        title="Blog analytics"
        description="Traffic for post pages and blog index."
        breadcrumbs={
          <AdminBreadcrumbs
            items={[
              { label: "Posts", href: "/admin/blog" },
              { label: "Analytics" },
            ]}
          />
        }
      />
      <nav className="mb-6 flex flex-wrap gap-2" aria-label="Date range">
        {RANGES.map((days) => (
          <Link
            key={days}
            href={`/admin/blog/analytics?range=${days}`}
            className={`rounded-[var(--radius-control)] px-3 py-1.5 text-sm ${
              range === days
                ? "bg-[var(--brand-primary-action)] text-[var(--on-primary)]"
                : "border border-[var(--border)] hover:bg-[var(--surface-raised)]"
            }`}
          >
            {days} days
          </Link>
        ))}
      </nav>
      {stats ? (
        <div className="flex flex-col gap-8">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Post views" value={stats.totalViews} />
            <Stat label="Unique visitors" value={stats.uniqueVisitors} />
            <Stat label="Avg / post" value={stats.avgPerPost.toFixed(1)} />
            <Stat label="Share of site" value={`${stats.blogSharePct.toFixed(1)}%`} />
          </div>
          <p className="text-sm text-[var(--muted)]">
            Blog index views: {stats.indexViews}
          </p>
          <section>
            <h2 className="mb-3 text-lg font-medium">Daily blog views</h2>
            <DailyChart
              daily={stats.daily.map((d) => ({
                day: d.day,
                views: d.views,
                visitors: d.visitors,
              }))}
              days={range}
            />
          </section>
          <section>
            <h2 className="mb-2 text-base font-medium">Top posts</h2>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-[var(--muted)]">
                  <th className="py-1 font-normal">Title</th>
                  <th className="py-1 font-normal">Views</th>
                  <th className="py-1 font-normal">Uniques</th>
                  <th className="py-1 font-normal">Trend</th>
                  <th className="py-1 font-normal">Referrer</th>
                </tr>
              </thead>
              <tbody>
                {stats.topPosts.map((p) => (
                  <tr key={p.path} className="border-b border-[var(--border)]/60">
                    <td className="py-1.5 pr-2">
                      {p.slug ? (
                        <Link
                          href={`/${p.locale}/blog/${p.slug}`}
                          className="text-[var(--accent-text)]"
                        >
                          {p.title}
                        </Link>
                      ) : (
                        p.title
                      )}
                    </td>
                    <td className="py-1.5">{p.views}</td>
                    <td className="py-1.5">{p.visitors}</td>
                    <td className="py-1.5">{formatTrend(p.trendPct)}</td>
                    <td className="py-1.5 font-mono text-xs">{p.topReferrer ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <div className="grid gap-6 lg:grid-cols-2">
            <Rank
              title="Top tags"
              rows={stats.topTags.map((t) => [tagLabel(t.tag), t.views])}
            />
            <Rank title="Referrers" rows={stats.referrers.map((r) => [r.referrer_host, r.views])} />
            <Rank title="Countries" rows={stats.countries.map((c) => [c.country, c.views])} />
            <Rank title="Locales" rows={stats.locales.map((l) => [l.locale, l.views])} />
          </div>
        </div>
      ) : (
        <p className="text-sm text-[var(--muted)]">Connect DATABASE_URL for analytics.</p>
      )}
    </AdminShell>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--surface)] p-4">
      <p className="text-xs text-[var(--muted)]">{label}</p>
      <p className="mt-1 text-2xl font-medium">{value}</p>
    </div>
  );
}

function Rank({ title, rows }: { title: string; rows: [string, number][] }) {
  return (
    <section>
      <h2 className="mb-2 text-base font-medium">{title}</h2>
      <table className="w-full text-sm">
        <tbody>
          {rows.map(([name, views]) => (
            <tr key={name} className="border-b border-[var(--border)]/60">
              <td className="py-1 pr-2">{name}</td>
              <td className="py-1">{views}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}