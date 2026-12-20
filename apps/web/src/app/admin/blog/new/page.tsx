import { AdminLogin } from "@/components/admin/admin-login";
import { AdminShell } from "@/components/admin/admin-shell";
import { BlogEditor } from "@/components/admin/blog-editor";
import { getAdminConfig, hasDatabase } from "@/lib/admin/config";
import { readAdminSession } from "@/lib/admin/cookies";

export default async function AdminBlogNewPage() {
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

  return (
    <AdminShell>
      <h1 className="type-display-sm mb-6">New post</h1>
      {!hasDatabase() ? (
        <p className="text-sm text-[var(--muted)]">Connect DATABASE_URL to create posts.</p>
      ) : (
        <BlogEditor
          initial={{
            title: "",
            slug: "",
            locale: "en",
            description: "",
            tags: "",
            author: "Eristack",
            body_md: "",
          }}
        />
      )}
    </AdminShell>
  );
}