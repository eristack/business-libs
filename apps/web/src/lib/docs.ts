import fs from "node:fs";
import path from "node:path";
import { parseFrontmatter } from "@/lib/frontmatter";
import {
  packageBySlug,
  packageDirectory,
  packagesWithDocs,
  type SitePackageSlug,
} from "@/lib/site-data";

export type DocPackageSlug = SitePackageSlug;

export type DocMeta = {
  title: string;
  description?: string;
  slug: string;
  href: string;
  sourcePath: string;
};

export type DocNavSection = {
  label: string;
  folder: string | null;
  pages: DocMeta[];
};

export type DocPage = DocMeta & {
  content: string;
  packageSlug: DocPackageSlug;
};

const repoRoot = path.resolve(process.cwd(), "../..");

function docsDir(packageSlug: string) {
  return path.join(repoRoot, packageDirectory(packageSlug), "docs");
}

/** Relative file for a doc slug: `slug.md`, or `slug/index.md` for folder indexes. */
function docFileRel(packageSlug: string, slug: string) {
  const flat = `${slug}.md`;
  if (fs.existsSync(path.join(docsDir(packageSlug), flat))) return flat;
  return `${slug}/index.md`;
}

export function docSourcePath(packageSlug: string, slug: string) {
  return `${packageDirectory(packageSlug)}/docs/${docFileRel(packageSlug, slug)}`;
}

function docHref(packageSlug: string, slug: string) {
  return slug === "index" ? `/docs/${packageSlug}` : `/docs/${packageSlug}/${slug}`;
}

export function getDocPackages() {
  return packagesWithDocs().map((pkg) => ({
    ...pkg,
    pages: listDocs(pkg.slug),
  }));
}

export function listDocs(packageSlug: DocPackageSlug): DocMeta[] {
  const pkg = packageBySlug(packageSlug);
  if (!pkg || pkg.docPages.length === 0) return [];

  return pkg.docPages.map((page) => ({
    slug: page.slug,
    title: page.title,
    description: page.description || undefined,
    href: docHref(packageSlug, page.slug),
    sourcePath: docSourcePath(packageSlug, page.slug),
  }));
}

export function listDocNavSections(
  packageSlug: DocPackageSlug,
): DocNavSection[] {
  const pkg = packageBySlug(packageSlug);
  const pages = listDocs(packageSlug);
  if (pages.length === 0) return [];

  const bySlug = new Map(pages.map((page) => [page.slug, page]));
  const navGroups = pkg?.nav ?? [];

  if (navGroups.length === 0) {
    return [{ label: "", folder: null, pages }];
  }

  return navGroups
    .map((group) => ({
      label: group.label,
      folder: group.folder,
      pages: group.pages
        .map((slug) => bySlug.get(slug))
        .filter((page): page is DocMeta => page !== undefined),
    }))
    .filter((section) => section.pages.length > 0);
}

/** Doc pages in sidebar nav order (prev/next pager). */
export function listDocsInNavOrder(packageSlug: DocPackageSlug): DocMeta[] {
  return listDocNavSections(packageSlug).flatMap((section) => section.pages);
}

export function getDoc(
  packageSlug: DocPackageSlug,
  slug = "index",
): DocPage | null {
  const pkg = packageBySlug(packageSlug);
  if (!pkg) return null;

  const catalogPage = pkg.docPages.find((page) => page.slug === slug);
  if (!catalogPage) return null;

  const filePath = path.join(docsDir(packageSlug), docFileRel(packageSlug, slug));
  if (!fs.existsSync(filePath)) return null;

  const raw = fs.readFileSync(filePath, "utf8");
  const { data, content } = parseFrontmatter(raw);
  const title = catalogPage.title || data.title || slug;

  return {
    packageSlug,
    slug,
    title,
    description: catalogPage.description || data.description,
    href: docHref(packageSlug, slug),
    sourcePath: docSourcePath(packageSlug, slug),
    content,
  };
}

export function docSlugFromPathSegments(segments: string[] | undefined): string {
  if (!segments || segments.length === 0) return "index";
  return segments.join("/");
}

export function docPathSegments(slug: string): string[] {
  if (slug === "index") return ["index"];
  return slug.split("/").filter(Boolean);
}

export function rawDocMarkdown(doc: DocPage): string {
  const hasH1 = /^#\s+.+\s*$/m.test(doc.content);
  if (hasH1) return doc.content;
  return `# ${doc.title}\n\n${doc.content}`;
}

export function isDocPackageSlug(value: string): value is DocPackageSlug {
  const pkg = packageBySlug(value);
  return pkg !== undefined && pkg.docPages.length > 0;
}

export function allDocStaticParams(): Array<{
  package: string;
  slug: string[];
}> {
  const params: Array<{ package: string; slug: string[] }> = [];
  for (const pkg of packagesWithDocs()) {
    for (const page of pkg.docPages) {
      if (page.slug === "index") continue;
      params.push({
        package: pkg.slug,
        slug: docPathSegments(page.slug),
      });
    }
  }
  return params;
}

export function allMdStaticParams(): Array<{
  package: string;
  slug: string[];
}> {
  const params: Array<{ package: string; slug: string[] }> = [];
  for (const pkg of packagesWithDocs()) {
    for (const page of pkg.docPages) {
      params.push({
        package: pkg.slug,
        slug: docPathSegments(page.slug),
      });
    }
  }
  return params;
}