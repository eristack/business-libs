import Link from "next/link";
import { AdminLogin } from "@/components/admin/admin-login";
import { AdminShell } from "@/components/admin/admin-shell";
import {
  listAllBlogPosts,
  postStatus,
} from "@/lib/admin/blog-admin";
import { getAdminConfig, hasDatabase } from "@/lib/admin/config";
import { readAdminSession } from "@/lib/admin/cookies";
import { getSqlRunner } from "@/lib/admin/db";
import { localizedSiteUrl } from "@/lib/site-config";

export default async function AdminBlogListPage() {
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

  const sql = getSqlRunner();
  const posts = sql && hasDatabase() ? await listAllBlogPosts(sql) : [];
  const now = new Date();

  return (
    <AdminShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="type-display-sm">Blog</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Database posts (drafts included). Markdown files remain on disk when DB unset.
          </p>
        </div>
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
      {posts.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">No posts in the database yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--muted)]">
                <th className="py-2 pr-3 font-normal">Title</th>
                <th className="py-2 pr-3 font-normal">Locale</th>
                <th className="py-2 pr-3 font-normal">Status</th>
                <th className="py-2 pr-3 font-normal">Updated</th>
                <th className="py-2 font-normal">Public</th>
              </tr>
            </thead>
            <tbody>
              {posts.map((post) => {
                const status = postStatus(post.published_at, now);
                const publicHref =
                  status === "published"
                    ? localizedSiteUrl(post.locale, `blog/${post.slug}`)
                    : null;
                return (
                  <tr key={post.id} className="border-b border-[var(--border)]/60">
                    <td className="py-2 pr-3">
                      <Link
                        href={`/admin/blog/${post.id}`}
                        className="text-[var(--accent-text)] hover:underline"
                      >
                        {post.title}
                      </Link>
                    </td>
                    <td className="py-2 pr-3 font-mono text-xs">{post.locale}</td>
                    <td className="py-2 pr-3">{status}</td>
                    <td className="py-2 pr-3 font-mono text-xs">
                      {post.updated_at.toISOString().slice(0, 10)}
                    </td>
                    <td className="py-2">
                      {publicHref ? (
                        <a
                          href={publicHref}
                          className="text-[var(--accent-text)] hover:underline"
                        >
                          View
                        </a>
                      ) : (
                        <span className="text-[var(--muted)]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </AdminShell>
  );
}