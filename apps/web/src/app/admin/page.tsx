import Link from "next/link";
import { AdminLogin } from "@/components/admin/admin-login";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminShell } from "@/components/admin/admin-shell";
import { DailyChart } from "@/components/admin/daily-chart";
import { fetchDashboardTopPosts } from "@/lib/admin/blog-analytics";
import {
  fetchDashboardStats,
  type AnalyticsRangeDays,
} from "@/lib/admin/analytics";
import { getAdminConfig, hasDatabase } from "@/lib/admin/config";
import { readAdminSession } from "@/lib/admin/cookies";
import { getSqlRunner } from "@/lib/admin/db";

const RANGES: AnalyticsRangeDays[] = [7, 30, 90];

function parseRange(raw: string | undefined): AnalyticsRangeDays {
  const n = Number(raw);
  if (n === 30 || n === 90) return n;
  return 7;
}

export default async function AdminDashboardPage({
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
    sql && hasDatabase() ? await fetchDashboardStats(sql, range) : null;
  const topPosts =
    sql && hasDatabase() ? await fetchDashboardTopPosts(sql, range) : [];

  return (
    <AdminShell topBar={<p className="text-sm font-medium">Dashboard</p>}>
      <AdminPageHeader
        title="Traffic"
        description="Page views from the public site beacon."
        actions={
          <Link
            href="/admin/blog/analytics"
            className="rounded-[var(--radius-control)] border border-[var(--border)] px-3 py-1.5 text-sm hover:bg-[var(--surface-raised)]"
          >
            Blog analytics
          </Link>
        }
      />
      {!hasDatabase() ? (
        <Notice>
          Connect DATABASE_URL to store analytics. The beacon still returns 204.
        </Notice>
      ) : null}
      <nav className="flex flex-wrap gap-2" aria-label="Date range">
        {RANGES.map((days) => (
          <Link
            key={days}
            href={`/admin?range=${days}`}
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
        <div className="mt-8 flex flex-col gap-8">
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Total views" value={stats.totalViews} />
            <StatCard label="Unique visitors" value={stats.uniqueVisitors} />
            <StatCard
              label="Avg views / visitor"
              value={stats.avgViewsPerVisitor.toFixed(1)}
            />
          </div>
          <section>
            <h2 className="mb-3 text-lg font-medium">Daily traffic</h2>
            <DailyChart daily={stats.daily} days={range} />
          </section>
          {topPosts.length > 0 ? (
            <section>
              <h2 className="mb-2 text-base font-medium">Top blog posts</h2>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] text-[var(--muted)]">
                    <th className="py-1 font-normal">Post</th>
                    <th className="py-1 font-normal">Views</th>
                  </tr>
                </thead>
                <tbody>
                  {topPosts.map((p) => (
                    <tr key={p.path} className="border-b border-[var(--border)]/60">
                      <td className="py-1.5 pr-2">{p.title}</td>
                      <td className="py-1.5">{p.views}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          ) : null}
          <RankTables stats={stats} />
        </div>
      ) : (
        <Notice>No analytics data yet, or database unavailable.</Notice>
      )}
    </AdminShell>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--surface)] p-4">
      <p className="text-xs text-[var(--muted)]">{label}</p>
      <p className="mt-1 text-2xl font-medium">{value}</p>
    </div>
  );
}

function RankTables({
  stats,
}: {
  stats: Awaited<ReturnType<typeof fetchDashboardStats>>;
}) {
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <RankTable title="Top pages" nameLabel="Page" rows={stats.topPages.map((r) => [r.path, r.views])} />
      <RankTable
        title="Top referrers" nameLabel="Referrer"
        rows={stats.topReferrers.map((r) => [r.referrer_host, r.views])}
      />
      <RankTable
        title="Countries" nameLabel="Country"
        rows={stats.countries.map((r) => [r.country, r.views])}
      />
      <RankTable
        title="Devices" nameLabel="Device"
        rows={stats.devices.map((r) => [r.device, r.views])}
      />
      <RankTable
        title="Locales" nameLabel="Locale"
        rows={stats.locales.map((r) => [r.locale, r.views])}
      />
    </div>
  );
}

function RankTable({
  title,
  nameLabel,
  rows,
}: {
  title: string;
  nameLabel: string;
  rows: [string, number][];
}) {
  return (
    <section>
      <h2 className="mb-2 text-base font-medium">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">No data</p>
      ) : (
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] text-[var(--muted)]">
              <th className="py-1 pr-2 font-normal">{nameLabel}</th>
              <th className="py-1 font-normal">Views</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([name, views]) => (
              <tr key={name} className="border-b border-[var(--border)]/60">
                <td className="py-1.5 pr-2 font-mono text-xs break-all">{name}</td>
                <td className="py-1.5">{views}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--muted)]">
      {children}
    </p>
  );
}