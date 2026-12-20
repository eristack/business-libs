"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BarChart3,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeft,
  ExternalLink,
} from "lucide-react";
import { adminLogoutAction } from "@/app/admin/actions";
import { AdminToastProvider } from "@/components/admin/admin-toast";
import { siteConfig } from "@/lib/site-config";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/blog", label: "Posts", icon: FileText, exact: false },
  {
    href: "/admin/blog/analytics",
    label: "Blog analytics",
    icon: BarChart3,
    exact: false,
  },
] as const;

function NavLink({
  href,
  label,
  icon: Icon,
  exact,
  collapsed,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  exact: boolean;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const active = exact ? pathname === href : pathname.startsWith(href);
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={`flex items-center gap-3 rounded-[var(--radius-control)] px-3 py-2 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-primary)] ${
        active
          ? "bg-[var(--surface-raised)] text-[var(--foreground)]"
          : "text-[var(--muted)] hover:bg-[var(--surface-raised)]/60 hover:text-[var(--foreground)]"
      }`}
      aria-current={active ? "page" : undefined}
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      <span className={collapsed ? "sr-only md:not-sr-only md:inline" : ""}>
        {label}
      </span>
    </Link>
  );
}

export function AdminShell({
  children,
  topBar,
}: {
  children: React.ReactNode;
  topBar?: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const sidebar = (
    <div className="flex h-full flex-col gap-1 p-3">
      <p
        className={`mb-3 px-3 text-xs font-medium uppercase tracking-wide text-[var(--muted)] ${
          collapsed ? "sr-only md:not-sr-only" : ""
        }`}
      >
        Admin
      </p>
      {NAV.map((item) => (
        <NavLink
          key={item.href}
          {...item}
          collapsed={collapsed}
          onNavigate={() => setMobileOpen(false)}
        />
      ))}
      <div className="mt-auto flex flex-col gap-1 border-t border-[var(--border)] pt-3">
        <Link
          href="/en"
          className="flex items-center gap-3 rounded-[var(--radius-control)] px-3 py-2 text-sm text-[var(--muted)] hover:bg-[var(--surface-raised)]/60 hover:text-[var(--foreground)]"
        >
          <ExternalLink className="size-4 shrink-0" aria-hidden />
          <span className={collapsed ? "sr-only md:not-sr-only md:inline" : ""}>
            View site
          </span>
        </Link>
        <form action={adminLogoutAction}>
          <button
            type="submit"
            className="flex w-full items-center gap-3 rounded-[var(--radius-control)] px-3 py-2 text-left text-sm text-[var(--muted)] hover:bg-[var(--surface-raised)]/60 hover:text-[var(--foreground)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-primary)]"
          >
            <LogOut className="size-4 shrink-0" aria-hidden />
            <span className={collapsed ? "sr-only md:not-sr-only md:inline" : ""}>
              Logout
            </span>
          </button>
        </form>
        <p
          className={`px-3 pt-2 text-xs text-[var(--muted)] ${collapsed ? "sr-only md:not-sr-only" : ""}`}
          title="Signed in"
        >
          Signed in
        </p>
      </div>
    </div>
  );

  return (
    <AdminToastProvider>
      <div className="flex min-h-dvh bg-[var(--canvas)] text-[var(--foreground)]">
        <aside
          className={`hidden border-r border-[var(--border)] bg-[var(--surface)] md:flex md:flex-col ${
            collapsed ? "w-[4.5rem]" : "w-56"
          }`}
        >
          {sidebar}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="m-3 mt-0 rounded-[var(--radius-control)] border border-[var(--border)] p-2 text-[var(--muted)] hover:bg-[var(--surface-raised)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-primary)]"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeft className="size-4" aria-hidden />
            ) : (
              <PanelLeftClose className="size-4" aria-hidden />
            )}
          </button>
        </aside>

        {mobileOpen ? (
          <div className="fixed inset-0 z-40 md:hidden">
            <button
              type="button"
              className="absolute inset-0 bg-black/60"
              aria-label="Close menu"
              onClick={() => setMobileOpen(false)}
            />
            <aside className="relative z-10 flex h-full w-64 flex-col border-r border-[var(--border)] bg-[var(--surface)]">
              {sidebar}
            </aside>
          </div>
        ) : null}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3">
            <button
              type="button"
              className="rounded-[var(--radius-control)] border border-[var(--border)] p-2 md:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="size-4" aria-hidden />
            </button>
            <div className="min-w-0 flex-1">{topBar}</div>
          </header>
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
          <footer className="border-t border-[var(--border)] px-4 py-3 text-center text-xs text-[var(--muted)]">
            {siteConfig.name} · private admin
          </footer>
        </div>
      </div>
    </AdminToastProvider>
  );
}