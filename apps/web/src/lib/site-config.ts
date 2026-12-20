/** Site-wide constants — keep tiny so layout, /docs, and SEO don’t pull the package catalog. */

const contactKinds = ["link", "mailto", "form"] as const;
export type ContactKind = (typeof contactKinds)[number];

function readEnv(key: string, fallback: string): string {
  const value = process.env[key]?.trim();
  return value && value.length > 0 ? value : fallback;
}

function readContactKind(): ContactKind {
  const raw = readEnv("NEXT_PUBLIC_CONTACT_KIND", "link");
  return contactKinds.includes(raw as ContactKind)
    ? (raw as ContactKind)
    : "link";
}

export const siteConfig = {
  name: "Eristack",
  tagline: "Enterprise business libraries for TypeScript",
  description:
    "Open enterprise libraries for money, timestamps, auth, document numbers, S3 file uploads, AI workflow, and the other domain building blocks business stacks take for granted.",
  url: readEnv("NEXT_PUBLIC_SITE_URL", "https://eristack.dev"),
  github: "https://github.com/eristack/business-libs",
  org: "https://github.com/eristack",
  npmOrg: "https://www.npmjs.com/org/eristack",
  erista: "https://erista.id",
  supportEmail: "support@eristack.dev",
  partnersEmail: "partners@eristack.dev",
  contact: {
    kind: readContactKind(),
    href: readEnv("NEXT_PUBLIC_CONTACT_HREF", "https://erista.id"),
  },
} as const;

export function packageDocsGithubHref(directory: string): string {
  return `${siteConfig.github}/tree/main/${directory}/docs`;
}

export function localizedSiteUrl(locale: string, path = ""): string {
  const base = siteConfig.url.replace(/\/$/, "");
  const normalized = path.startsWith("/") ? path : path ? `/${path}` : "";
  if (!normalized || normalized === "/") {
    return `${base}/${locale}`;
  }
  return `${base}/${locale}${normalized}`;
}