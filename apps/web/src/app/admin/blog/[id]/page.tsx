import { notFound } from "next/navigation";
import { AdminLogin } from "@/components/admin/admin-login";
import { AdminShell } from "@/components/admin/admin-shell";
import { BlogEditor } from "@/components/admin/blog-editor";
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
      <AdminShell>
        <p className="text-sm text-[var(--muted)]">Connect DATABASE_URL to edit posts.</p>
      </AdminShell>
    );
  }

  const { id } = await params;
  const sql = getSqlRunner();
  if (!sql) notFound();
  const post = await getBlogPostById(sql, id);
  if (!post) notFound();

  return (
    <AdminShell>
      <h1 className="type-display-sm mb-6">Edit post</h1>
      <BlogEditor
        initial={{
          id: post.id,
          title: post.title,
          slug: post.slug,
          locale: post.locale,
          description: post.description,
          tags: post.tags.join(", "),
          author: post.author,
          body_md: post.body_md,
        }}
      />
    </AdminShell>
  );
}