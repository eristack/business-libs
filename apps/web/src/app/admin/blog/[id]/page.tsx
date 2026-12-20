import { notFound } from "next/navigation";
import { AdminLogin } from "@/components/admin/admin-login";
import { AdminBreadcrumbs } from "@/components/admin/admin-breadcrumbs";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminShell } from "@/components/admin/admin-shell";
import { BlogEditor } from "@/components/admin/blog-editor";
import { fetchPostAnalytics } from "@/lib/admin/blog-analytics";
import { getBlogPostById } from "@/lib/admin/blog-admin";
import { getAdminConfig, hasDatabase } from "@/lib/admin/config";
import { readAdminSession } from "@/lib/admin/cookies";
import { getSqlRunner } from "@/lib/admin/db";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminBlogEditPage({ params }: PageProps) {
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

  if (!hasDatabase()) {
    return (
      <AdminShell topBar={<p className="text-sm font-medium">Edit post</p>}>
        <p className="text-sm text-[var(--muted)]">Connect DATABASE_URL to edit posts.</p>
      </AdminShell>
    );
  }

  const { id } = await params;
  const sql = getSqlRunner();
  if (!sql) notFound();
  const post = await getBlogPostById(sql, id);
  if (!post) notFound();

  const otherLocale = post.locale === "en" ? "id" : "en";
  const trans = await sql.query(
    `SELECT id FROM blog_posts WHERE slug = $1 AND locale = $2 LIMIT 1`,
    [post.slug, otherLocale],
  );

  const analytics = await fetchPostAnalytics(sql, post.locale, post.slug);

  return (
    <AdminShell topBar={<p className="truncate text-sm font-medium">{post.title}</p>}>
      <AdminPageHeader
        title="Edit post"
        breadcrumbs={
          <AdminBreadcrumbs
            items={[
              { label: "Posts", href: "/admin/blog" },
              { label: post.title },
            ]}
          />
        }
      />
      <BlogEditor
        initial={{
          id: post.id,
          title: post.title,
          slug: post.slug,
          locale: post.locale,
          description: post.description,
          tags: post.tags,
          author: post.author,
          body_md: post.body_md,
          published_at: post.published_at?.toISOString() ?? null,
          analytics,
          translationId: trans[0] ? String(trans[0].id) : null,
        }}
      />
    </AdminShell>
  );
}