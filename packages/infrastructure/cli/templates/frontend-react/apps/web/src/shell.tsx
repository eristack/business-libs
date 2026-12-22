import { useAuthStatus } from "@eristack/access/jwt-auth/react";
import {
  MultitabRouterProvider,
  navigateToTab,
  useMultitabRouter,
} from "@eristack/ui/multitab/react/tanstack";
import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { t } from "./i18n.js";
import { useAppLocale } from "./locale-context.js";

function resolveRouteTab(pathname: string) {
  if (pathname === "/documents") return { title: "Documents" };
  if (pathname === "/documents/new") return { title: "New document" };
  if (pathname.startsWith("/documents/")) return { title: "Document" };
  return null;
}

function TabStrip() {
  const api = useMultitabRouter();
  return (
    <nav className="tabs" aria-label="Open tabs">
      {api.tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => navigateToTab(api, tab)}
        >
          {tab.title}
        </button>
      ))}
    </nav>
  );
}

export function AppShell() {
  const status = useAuthStatus();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { locale, setLocale } = useAppLocale();

  useEffect(() => {
    if (status === "anonymous" && pathname !== "/login") {
      void navigate({ to: "/login" });
    }
  }, [status, pathname, navigate]);

  return (
    <MultitabRouterProvider
      storageKey="erp.multitab"
      resolveRouteTab={resolveRouteTab}
    >
      <div className="shell">
        <header>
          <strong>{t(locale, "app.title")}</strong>
          <Link to="/documents">{t(locale, "document.list")}</Link>
          <Link to="/documents/new">{t(locale, "document.new")}</Link>
          <button type="button" data-locale="en" onClick={() => setLocale("en")}>
            {t(locale, "locale.en")}
          </button>
          <button type="button" data-locale="id" onClick={() => setLocale("id")}>
            {t(locale, "locale.id")}
          </button>
        </header>
        <TabStrip />
        <Outlet />
      </div>
    </MultitabRouterProvider>
  );
}
