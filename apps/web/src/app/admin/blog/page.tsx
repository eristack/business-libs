import Link from "next/link";
import { AdminLogin } from "@/components/admin/admin-login";
import { AdminShell } from "@/components/admin/admin-shell";
import { PostsList } from "@/components/admin/posts-list";
import {
  listBlogPostsFiltered,
  type BlogListSort,
  type BlogListStatus,
} from "@/lib/admin/blog-list";
import { getAdminConfig, hasDatabase } from "@/lib/admin/config";
import { readAdminSession } from "@/lib/admin/cookies";
import { getSqlRunner } from "@/lib/admin/db";

const TABS: BlogListStatus[] = ["all", "published", "scheduled", "draft"];

function parseSort(raw: string | undefined): BlogListSort {
  if (raw === "published" || raw === "title" || raw === "views") return raw;
  return "updated";
}

export default async function AdminBlogListPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    q?: string;
    locale?: string;
    sort?: string;
    dir?: string;
  }>;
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

  const sp = await searchParams;
  const status = (TABS.includes(sp.status as BlogListStatus)
    ? sp.status
    : "all") as BlogListStatus;
  const sort = parseSort(sp.sort);
  const sortDir = sp.dir === "asc" ? "asc" : "desc";

  const sql = getSqlRunner();
  const data =
    sql && hasDatabase()
      ? await listBlogPostsFiltered(sql, {
          status,
          q: sp.q,
          locale: sp.locale,
          sort,
          sortDir,
        })
      : { rows: [], counts: { all: 0, draft: 0, published: 0, scheduled: 0 } };

  const makeHref = (patch: Record<string, string>) => {
    const p = new URLSearchParams();
    const base = { status, q: sp.q ?? "", locale: sp.locale ?? "", sort, dir: sortDir, ...patch };
    for (const [k, v] of Object.entries(base)) {
      if (v) p.set(k, v);
    }
    return `/admin/blog?${p.toString()}`;
  };

  return (
    <AdminShell
      topBar={<p className="text-sm font-medium">Posts</p>}
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--muted)]">Database posts (drafts included).</p>
        <Link
          href="/admin/blog/new"
          className="rounded-[var(--radius-control)] bg-[var(--brand-primary-action)] px-4 py-2 text-sm text-[var(--on-primary)]"
        >
          New post
        </Link>
      </div>
      {!hasDatabase() ? (
        <p className="mb-4 rounded-[var(--radius-card)] border border-[var(--border)] px-4 py-3 text-sm text-[var(--muted)]">
          Connect DATABASE_URL to edit blog posts in admin.
        </p>
      ) : null}
      <nav className="mb-4 flex flex-wrap gap-2" aria-label="Status">
        {TABS.map((tab) => (
          <Link
            key={tab}
            href={makeHref({ status: tab })}
            className={`rounded-[var(--radius-control)] px-3 py-1.5 text-sm capitalize ${
              status === tab
                ? "bg-[var(--brand-primary-action)] text-[var(--on-primary)]"
                : "border border-[var(--border)] hover:bg-[var(--surface-raised)]"
            }`}
          >
            {tab} ({data.counts[tab]})
          </Link>
        ))}
      </nav>
      <form className="mb-4 flex flex-wrap gap-2" action="/admin/blog" method="get">
        <input type="hidden" name="status" value={status} />
        <input
          name="q"
          defaultValue={sp.q ?? ""}
          placeholder="Search title or slug"
          className="min-w-[12rem] flex-1 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)] px-3 py-1.5 text-sm"
        />
        <select
          name="locale"
          defaultValue={sp.locale ?? ""}
          className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-1.5 text-sm"
        >
          <option value="">All locales</option>
          <option value="en">en</option>
          <option value="id">id</option>
        </select>
        <select
          name="sort"
          defaultValue={sort}
          className="rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface-raised)] px-2 py-1.5 text-sm"
        >
          <option value="updated">Updated</option>
          <option value="published">Published</option>
          <option value="title">Title</option>
          <option value="views">Views (30d)</option>
        </select>
        <button
          type="submit"
          className="rounded-[var(--radius-control)] border border-[var(--border)] px-3 py-1.5 text-sm"
        >
          Apply
        </button>
      </form>
      {data.rows.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">No posts match this filter.</p>
      ) : (
        <PostsList rows={data.rows} />
      )}
    </AdminShell>
  );
}