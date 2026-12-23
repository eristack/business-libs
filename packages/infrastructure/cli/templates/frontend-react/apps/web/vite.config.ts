import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const api = process.env.API_PROXY_TARGET?.trim() || "http://127.0.0.1:3001";

/** SPA routes share `/documents` with the API. HTML navigations stay on the web app. */
function spaOrApi(req: {
  headers: { accept?: string | string[] };
}): string | undefined {
  const accept = req.headers.accept;
  const value = Array.isArray(accept) ? accept.join(",") : (accept ?? "");
  if (value.includes("text/html")) return "/index.html";
  return undefined;
}

// Keep the browser's Host header: a multi-tenant API reads the tenant from it.
const toApi = { target: api, changeOrigin: false };

const proxy = {
  "/auth": toApi,
  "/documents": { ...toApi, bypass: spaOrApi },
  "/document-lines": toApi,
  "/health": toApi,
};

/**
 * Built `@eristack/access/jwt-auth/react` uses classic JSX (`React.createElement`)
 * without importing React. Vite's automatic runtime does not define that binding.
 */
function injectClassicReact(): Plugin {
  return {
    name: "inject-classic-react",
    enforce: "pre",
    transform(code) {
      if (!code.includes("React.createElement") && !code.includes("React.Fragment")) {
        return;
      }
      if (/\bimport\s+React\b/.test(code) || /\bimport\s+\*\s+as\s+React\b/.test(code)) {
        return;
      }
      return { code: `import React from "react";\n${code}`, map: null };
    },
  };
}

export default defineConfig({
  plugins: [injectClassicReact(), react()],
  resolve: {
    // --link-workspace resolves peer react from business-libs; keep one copy.
    dedupe: ["react", "react-dom", "@tanstack/react-query", "@tanstack/react-router"],
  },
  server: { proxy },
  preview: { proxy },
});

