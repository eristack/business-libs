import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { JwtAuthProvider } from "@eristack/access/jwt-auth/react";
import { DensityProvider, densityClassNames } from "@eristack/ui/design-system/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { authClient } from "./auth.js";
import { LocaleProvider } from "./locale-context.js";
import { router } from "./router.js";
import "./index.css";

const queryClient = new QueryClient();

createRoot(document.getElementById("root")!).render(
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
  </StrictMode>,
);
