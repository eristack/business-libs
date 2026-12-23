import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
  useRouterState,
} from "@tanstack/react-router";
import { fromSearch, toSearch, type DataGridSearch } from "@eristack/runtime/data-grid";
import { useAppLocale } from "./locale-context.js";
import { AppShell } from "./shell.js";
import { documentGridSchema } from "./schema.js";
import { DocumentDetailPage } from "./pages/document-detail.js";
import { DocumentNewPage } from "./pages/document-new.js";
import { DocumentsListPage } from "./pages/documents-list.js";
import { LoginPage } from "./pages/login.js";

const rootRoute = createRootRoute({
  component: function Root() {
    // The matched page, not the address: the address changes before the page does.
    const signingIn = useRouterState({
      select: (state) => state.matches.some((match) => match.routeId === "/login"),
    });
    if (signingIn) return <Outlet />;
    return <AppShell />;
  },
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/login",
  component: function LoginRoute() {
    const { locale } = useAppLocale();
    return <LoginPage locale={locale} />;
  },
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  beforeLoad: () => {
    throw redirect({ to: "/documents" });
  },
});

const documentsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/documents",
  validateSearch: (search: Record<string, unknown>): DataGridSearch =>
    toSearch(fromSearch(search, documentGridSchema)),
  component: function DocumentsRoute() {
    const { locale } = useAppLocale();
    return <DocumentsListPage locale={locale} />;
  },
});

const documentNewRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/documents/new",
  component: function DocumentNewRoute() {
    const { locale } = useAppLocale();
    return <DocumentNewPage locale={locale} />;
  },
});

const documentDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/documents/$id",
  component: function DocumentDetailRoute() {
    const { id } = documentDetailRoute.useParams();
    const { locale } = useAppLocale();
    return <DocumentDetailPage id={id} locale={locale} />;
  },
});

const routeTree = rootRoute.addChildren([
  loginRoute,
  indexRoute,
  documentsRoute,
  documentNewRoute,
  documentDetailRoute,
]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
