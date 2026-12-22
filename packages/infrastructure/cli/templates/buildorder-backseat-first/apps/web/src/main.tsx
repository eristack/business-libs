import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { JwtAuthProvider } from "@eristack/access/jwt-auth/react";
import { BackseatDevtools, BackseatProvider } from "@eristack/backseat/react";
import { DensityProvider, densityClassNames } from "@eristack/ui/design-system/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { authClient } from "./auth.js";
import { dataSource } from "./data-source.js";
import { LocaleProvider } from "./locale-context.js";
import { router } from "./router.js";
import "./index.css";

const queryClient = new QueryClient();

async function boot() {
  const backseat =
    dataSource() === "backseat"
      ? await (async () => {
          const { installBackseatFetch, ensureBackseatReady } = await import(
            "./backseat/fetch-shim.js"
          );
          installBackseatFetch();
          return ensureBackseatReady();
        })()
      : null;

  const tree = (
    <StrictMode>
      <DensityProvider density="comfortable">
        <div className={densityClassNames("comfortable")}>
          <QueryClientProvider client={queryClient}>
            <JwtAuthProvider client={authClient}>
              <LocaleProvider>
                <RouterProvider router={router} />
              </LocaleProvider>
            </JwtAuthProvider>
          </QueryClientProvider>
        </div>
      </DensityProvider>
    </StrictMode>
  );

  createRoot(document.getElementById("root")!).render(
    backseat ? (
      <BackseatProvider backseat={backseat}>
        {tree}
        {import.meta.env.DEV ? <BackseatDevtools position="bottom-right" /> : null}
      </BackseatProvider>
    ) : (
      tree
    ),
  );
}

void boot();
