import { AdminLogin } from "@/components/admin/admin-login";
import { AdminBreadcrumbs } from "@/components/admin/admin-breadcrumbs";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminShell } from "@/components/admin/admin-shell";
import { BlogEditor } from "@/components/admin/blog-editor";
import { getAdminConfig, hasDatabase } from "@/lib/admin/config";
import { readAdminSession } from "@/lib/admin/cookies";

export default async function AdminBlogNewPage({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string; locale?: string }>;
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

  if (!hasDatabase()) {
    return (
      <AdminShell topBar={<p className="text-sm font-medium">New post</p>}>
        <p className="text-sm text-[var(--muted)]">Connect DATABASE_URL to create posts.</p>
      </AdminShell>
    );
  }

  const sp = await searchParams;
  const locale = sp.locale === "id" ? "id" : "en";

  return (
    <AdminShell topBar={<p className="text-sm font-medium">New post</p>}>
      <AdminPageHeader
        title="New post"
        breadcrumbs={
          <AdminBreadcrumbs
            items={[
              { label: "Posts", href: "/admin/blog" },
              { label: "New" },
            ]}
          />
        }
      />
      <BlogEditor
        initial={{
          title: "",
          slug: sp.slug ?? "",
          locale,
          description: "",
          tags: [],
          author: "Eristack",
          body_md: "",
          published_at: null,
          translationId: null,
        }}
      />
    </AdminShell>
  );
}