import siteDataJson from "../generated/site-data.json";

export type SiteDocPage = {
  slug: string;
  title: string;
  description: string;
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
  tenets: unknown[];
};

export const siteData: SiteData = siteDataJson;

export function packageBySlug(slug: string): SitePackage | undefined {
  return siteData.packages.find((pkg) => pkg.slug === slug);
}

export function docsFor(slug: string): SiteDocPage[] {
  return packageBySlug(slug)?.docPages ?? [];
}