import fs from "node:fs";
import path from "node:path";
import { parseFrontmatter } from "@/lib/frontmatter";
import { packageDirectory, packages } from "@/lib/site";

export type DocPackageSlug = (typeof packages)[number]["slug"];

export type DocMeta = {
  title: string;
  description?: string;
  slug: string;
  href: string;
  sourcePath: string;
};

export type DocMetaSection = {
  label: string;
  pages: string[];
};

export type DocNavSection = {
  label: string;
  pages: DocMeta[];
};

export type DocPage = DocMeta & {
  content: string;
  packageSlug: DocPackageSlug;
};

type DocCatalogMeta = {
  title?: string;
  pages: string[];
  sections: DocMetaSection[];
};

const repoRoot = path.resolve(process.cwd(), "../..");

function docsDir(packageSlug: string) {
  return path.join(repoRoot, packageDirectory(packageSlug), "docs");
}

export function docSourcePath(packageSlug: string, slug: string) {
  return `${packageDirectory(packageSlug)}/docs/${slug}.md`;
}

function readDocCatalogMeta(packageSlug: string): DocCatalogMeta | null {
  const metaPath = path.join(docsDir(packageSlug), "_meta.json");
  if (!fs.existsSync(metaPath)) return null;

  const raw = JSON.parse(fs.readFileSync(metaPath, "utf8")) as Record<
    string,
    unknown
  >;

  const pages = Array.isArray(raw.pages)
    ? raw.pages.filter((slug): slug is string => typeof slug === "string")
    : Object.keys(raw).filter(
        (key) =>
          key !== "title" &&
          key !== "pages" &&
          key !== "sections" &&
          typeof raw[key] === "string",
      );

  const sections = Array.isArray(raw.sections)
    ? raw.sections
        .filter(
          (section): section is DocMetaSection =>
            typeof section === "object" &&
            section !== null &&
            typeof (section as DocMetaSection).label === "string" &&
            Array.isArray((section as DocMetaSection).pages),
        )
        .map((section) => ({
          label: section.label,
          pages: section.pages.filter(
            (slug): slug is string => typeof slug === "string",
          ),
        }))
    : [];

  return {
    title: typeof raw.title === "string" ? raw.title : undefined,
    pages,
    sections,
  };
}

function titleFromMeta(packageSlug: string, slug: string): string | undefined {
  const metaPath = path.join(docsDir(packageSlug), "_meta.json");
  if (!fs.existsSync(metaPath)) return undefined;

  const raw = JSON.parse(fs.readFileSync(metaPath, "utf8")) as Record<
    string,
    unknown
  >;
  const label = raw[slug];
  return typeof label === "string" ? label : undefined;
}

function titleFromHeading(content: string): string | undefined {
  const match = content.match(/^#\s+(.+?)\s*$/m);
  return match?.[1]?.replace(/`/g, "").trim() || undefined;
}

/** `getting-started` → `Getting started`; `api-reference` → `API reference`. */
function humanizeSlug(slug: string): string {
  if (slug === "index") return "Overview";
  const words = slug.split("-").filter(Boolean);
  return words
    .map((word, i) => {
      if (/^(api|http|rest|sql|jwt|oauth|pbac|rbac|abac|s3|zod|erp|ui)$/i.test(word)) {
        return word.toUpperCase();
      }
      return i === 0 ? word[0].toUpperCase() + word.slice(1) : word;
    })
    .join(" ");
}

/** Frontmatter `title` is the contract (enforced by `pnpm sync --check`); the rest are safety nets. */
function resolveDocTitle(
  packageSlug: string,
  slug: string,
  data: Record<string, string>,
  content: string,
): string {
  return (
    data.title ||
    titleFromMeta(packageSlug, slug) ||
    titleFromHeading(content) ||
    humanizeSlug(slug)
  );
}

export function getDocPackages() {
  return packages
    .map((pkg) => ({
      ...pkg,
      pages: listDocs(pkg.slug),
    }))
    .filter((pkg) => pkg.pages.length > 0);
}

export function listDocs(packageSlug: DocPackageSlug): DocMeta[] {
  const dir = docsDir(packageSlug);
  if (!fs.existsSync(dir)) return [];

  const files = fs
    .readdirSync(dir)
    .filter((file) => file.endsWith(".md") && !file.startsWith("_"));

  const catalog = readDocCatalogMeta(packageSlug);
  const order = catalog?.pages ?? [];
  const bySlug = new Map(
    files.map((file) => {
      const slug = file.replace(/\.md$/, "");
      const raw = fs.readFileSync(path.join(dir, file), "utf8");
      const { data, content } = parseFrontmatter(raw);
      const title = resolveDocTitle(packageSlug, slug, data, content);
      return [
        slug,
        {
          slug,
          title,
          description: data.description,
          href:
            slug === "index"
              ? `/docs/${packageSlug}`
              : `/docs/${packageSlug}/${slug}`,
          sourcePath: docSourcePath(packageSlug, slug),
        } satisfies DocMeta,
      ] as const;
    }),
  );

  const ordered: DocMeta[] = [];
  for (const slug of order) {
    const page = bySlug.get(slug);
    if (page) {
      ordered.push(page);
      bySlug.delete(slug);
    }
  }

  for (const page of bySlug.values()) {
    ordered.push(page);
  }

  return ordered;
}

export function listDocNavSections(
  packageSlug: DocPackageSlug,
): DocNavSection[] {
  const pages = listDocs(packageSlug);
  const catalog = readDocCatalogMeta(packageSlug);
  const sections = catalog?.sections ?? [];

  if (sections.length === 0) {
    return pages.length > 0 ? [{ label: "", pages }] : [];
  }

  const bySlug = new Map(pages.map((page) => [page.slug, page]));

  return sections
    .map((section) => ({
      label: section.label,
      pages: section.pages
        .map((slug) => bySlug.get(slug))
        .filter((page): page is DocMeta => page !== undefined),
    }))
    .filter((section) => section.pages.length > 0);
}

export function getDoc(
  packageSlug: DocPackageSlug,
  slug = "index",
): DocPage | null {
  const filePath = path.join(docsDir(packageSlug), `${slug}.md`);
  if (!fs.existsSync(filePath)) return null;

  const raw = fs.readFileSync(filePath, "utf8");
  const { data, content } = parseFrontmatter(raw);
  const title = resolveDocTitle(packageSlug, slug, data, content);

  return {
    packageSlug,
    slug,
    title,
    description: data.description,
    href:
      slug === "index" ? `/docs/${packageSlug}` : `/docs/${packageSlug}/${slug}`,
    sourcePath: docSourcePath(packageSlug, slug),
    content,
  };
}

export function isDocPackageSlug(value: string): value is DocPackageSlug {
  return packages.some((pkg) => pkg.slug === value);
}
