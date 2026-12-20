export type SiteDataMinimal = {
  packages: Array<{
    slug: string;
    directory?: string;
    docPages: Array<{ slug: string }>;
  }>;
};