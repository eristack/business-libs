import Link from "next/link";
import { adminLogoutAction } from "@/app/admin/actions";
import { siteConfig } from "@/lib/site-config";

export function AdminShell({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh flex flex-col bg-[var(--canvas)] text-[var(--foreground)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3 sm:gap-6">
          <p className="type-data font-medium text-[var(--foreground)]">
            Eristack admin
          </p>
          <nav className="flex flex-wrap gap-3 text-sm" aria-label="Admin">
            <Link href="/admin" className="text-[var(--accent-text)] hover:underline">
              Dashboard
            </Link>
            <Link
              href="/admin/blog"
              className="text-[var(--accent-text)] hover:underline"
            >
              Blog
            </Link>
          </nav>
          <div className="ml-auto flex flex-wrap items-center gap-3 text-sm">
            <Link
              href="/en"
              className="text-[var(--muted)] hover:text-[var(--foreground)]"
            >
              View site
            </Link>
            <form action={adminLogoutAction}>
              <button
                type="submit"
                className="rounded-[var(--radius-control)] border border-[var(--border)] px-3 py-1.5 text-[var(--foreground)] hover:bg-[var(--surface-raised)]"
              >
                Logout
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
      <footer className="border-t border-[var(--border)] px-4 py-4 text-center text-xs text-[var(--muted)]">
        {siteConfig.name} · private admin
      </footer>
    </div>
  );
}