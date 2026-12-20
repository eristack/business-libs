import { siteConfig } from "@/lib/site-config";

export const maintainers = [
  {
    name: "Michael Lam",
    role: "Senior Software Engineer / Tech Lead",
    company: "Erista",
    github: "https://github.com/eristack",
    bioKey: "michaelBio" as const,
  },
] as const;

export const supportTierIds = ["community", "enterprise", "consultation"] as const;

export type SupportTierId = (typeof supportTierIds)[number];

export function supportTierCta(id: SupportTierId): {
  href: string;
  external: boolean;
} {
  switch (id) {
    case "community":
      return {
        href: `${siteConfig.github}/issues`,
        external: true,
      };
    case "enterprise":
      return {
        href: `mailto:${siteConfig.supportEmail}`,
        external: false,
      };
    case "consultation":
      return {
        href: `mailto:${siteConfig.partnersEmail}`,
        external: false,
      };
  }
}