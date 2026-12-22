import { packageTitle } from "@/lib/labels";
import siteDataJson from "../generated/site-data.json";

export type SiteDocPage = {
  slug: string;
  title: string;
  description: string;
};

export type SiteNavGroup = {
  label: string;
  folder: string | null;
  pages: string[];
};

export type SitePackage = {
  name: string;
  slug: string;
  category: string;
  directory: string;
  version: string;
  description: string;
  homepage?: string;
  subpaths: string[];
  docPages: SiteDocPage[];
  nav: SiteNavGroup[];
  skills: string[];
  hasTicket: boolean;
};

export type SiteMappingEntry = {
  old: string;
  new: string | null;
  status: string;
};

export type SiteStats = {
  packages: number;
  subpaths: number;
  docPages: number;
  skills: number;
  mappedSpecifiers: number;
  changesets: number;
};

export type SiteData = {
  packages: SitePackage[];
  stats: SiteStats;
  mapping: SiteMappingEntry[];
  roadmap: { id: string; title: string; kind: string; priority: number; package?: string }[];
  tenets: unknown[];
};

export const siteData: SiteData = siteDataJson;

export function packageBySlug(slug: string): SitePackage | undefined {
  return siteData.packages.find((pkg) => pkg.slug === slug);
}

export function docsFor(slug: string): SiteDocPage[] {
  return packageBySlug(slug)?.docPages ?? [];
}

export function getPackage(slug: string): SitePackage | undefined {
  return packageBySlug(slug);
}

export function packageDirectory(slug: string): string {
  return packageBySlug(slug)?.directory ?? `packages/${slug}`;
}

/** Layer labels for the docs hub and library picker (from generated catalog). */
export const docPackageCategories = [
  {
    id: "groups",
    label: "Groups",
    tagline: "Composed library groups — money, access, business rules, and UI.",
  },
  {
    id: "registries",
    label: "Registries",
    tagline: "Authoritative code lists — ISO, UN/LOCODE, and regional divisions.",
  },
  {
    id: "infrastructure",
    label: "Infrastructure",
    tagline: "Persistence, HTTP runtime, and cross-cutting platform utilities.",
  },
  {
    id: "ai",
    label: "AI",
    tagline: "Agent workflow knowledge, tickets, and discoverability skills.",
  },
] as const;

export function getDocCategory(categoryId: string) {
  return docPackageCategories.find((item) => item.id === categoryId);
}

/** Display title for a package in docs chrome (hand-written, see labels.ts). */
export function packageDisplayTitle(pkg: SitePackage): string {
  return packageTitle(pkg.slug);
}

export type SitePackageSlug = SitePackage["slug"];

export function packagesWithDocs(): SitePackage[] {
  return siteData.packages.filter((pkg) => pkg.docPages.length > 0);
}

/** Library packages shown in the regular package list. CLI is a product, not a package card. */
export function libraryPackages(): SitePackage[] {
  return siteData.packages.filter((pkg) => pkg.slug !== "cli");
}

/** Stack layer label for package cards (groups → folder name; else catalog category). */
export function packageLayerId(pkg: SitePackage): string {
  if (pkg.category === "groups") {
    const match = pkg.directory.match(/packages\/groups\/([^/]+)/);
    if (match?.[1]) return match[1];
  }
  return pkg.category;
}