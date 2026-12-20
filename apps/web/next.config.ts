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
        destination: "/en/sponsor",
        permanent: true,
      },
      {
        source: "/start",
        destination: "/en/get-started",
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