import path from "node:path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const repoRoot = path.join(__dirname, "../..");

const nextConfig: NextConfig = {
  outputFileTracingRoot: repoRoot,
  async redirects() {
    return [
      {
        source: "/relationship",
        destination: "/en",
        permanent: true,
      },
      {
        source: "/support-us",
        destination: "/en/community",
        permanent: true,
      },
      {
        source: "/start",
        destination: "/en/docs",
        permanent: true,
      },
      {
        source: "/:locale(en|id)/products",
        destination: "/:locale/docs",
        permanent: true,
      },
      {
        source: "/:locale(en|id)/story",
        destination: "/:locale/philosophy",
        permanent: true,
      },
      {
        source: "/:locale(en|id)/support",
        destination: "/:locale/community",
        permanent: true,
      },
      {
        source: "/:locale(en|id)/support-us",
        destination: "/:locale/community",
        permanent: true,
      },
      {
        source: "/:locale(en|id)/sponsor",
        destination: "/:locale/community",
        permanent: true,
      },
      {
        source: "/:locale(en|id)/get-started",
        destination: "/:locale/docs",
        permanent: true,
      },
    ];
  },
  outputFileTracingIncludes: {
    "/[locale]/blog": ["./content/blog/**/*"],
    "/[locale]/blog/[slug]": ["./content/blog/**/*"],
    "/[locale]/docs/[package]": ["../../packages/**/docs/**/*"],
    "/[locale]/docs/[package]/[slug]": ["../../packages/**/docs/**/*"],
  },
};

export default withNextIntl(nextConfig);