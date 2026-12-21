import { getTranslations } from "next-intl/server";
import { Markdown, stripDuplicateLeadingH1 } from "@/components/markdown";
import { DocsBreadcrumbs } from "@/components/docs/docs-breadcrumbs";
import { DocsOnThisPage } from "@/components/docs/docs-on-this-page";
import { DocsPager } from "@/components/docs/docs-pager";
import type { AppLocale } from "@/i18n/routing";
import {
  docSourcePath,
  extractDocHeadings,
  type DocMeta,
  type DocPackageSlug,
} from "@/lib/docs";
import { mdAlternateUrl } from "@/lib/seo";
import { getPackageRelease } from "@/lib/package-meta";
import { siteConfig } from "@/lib/site-config";
import { getPackage, packageDisplayTitle } from "@/lib/site-data";
import { PackageVersion } from "@/components/ui/package-version";

type DocsArticleProps = {
  locale: AppLocale;
  packageSlug: DocPackageSlug;
  title: string;
  description?: string;
  slug: string;
  content: string;
  pages: DocMeta[];
};

export async function DocsArticle({
  locale,
  packageSlug,
  title,
  description,
  slug,
  content,
  pages,
}: DocsArticleProps) {
  const t = await getTranslations("docsArticle");
  const tc = await getTranslations("common");
  const body = stripDuplicateLeadingH1(content, title);
  const headings = extractDocHeadings(body);
  const pkg = getPackage(packageSlug);
  const release = pkg ? getPackageRelease(pkg) : null;
  const sourcePath = docSourcePath(packageSlug, slug);
  const sourceUrl = `${siteConfig.github}/blob/main/${sourcePath}`;
  const mdUrl = mdAlternateUrl(packageSlug, slug);
  const packageTitle = pkg ? packageDisplayTitle(pkg) : packageSlug;

  return (
    <div className="flex min-w-0 flex-col gap-10 xl:flex-row xl:items-start xl:gap-12">
      <article className="min-w-0 flex-1 max-w-[68ch]">
        <DocsBreadcrumbs
          items={[
            { href: "/docs", label: t("breadcrumbDocs") },
            { href: `/docs/${packageSlug}`, label: packageTitle },
            { label: title },
          ]}
          className="mb-6"
        />

        <header className="border-b border-border pb-8">
          <h1 className="type-display-l text-foreground">{title}</h1>
          {description ? (
            <p className="mt-4 max-w-[56ch] text-lg leading-[1.55] text-muted">
              {description}
            </p>
          ) : null}
          <div className="mt-6 type-data flex flex-wrap items-center gap-x-4 gap-y-2 text-muted">
            {release ? (
              <>
                <PackageVersion version={release.version} newLabel={tc("packageNew")} />
                <span aria-hidden>·</span>
              </>
            ) : null}
            <a
              href={sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[var(--brand-primary)] hover:underline"
            >
              {t("editGitHub")}
            </a>
            <span aria-hidden>·</span>
            <a href={mdUrl} className="text-[var(--brand-primary)] hover:underline">
              {t("viewMarkdown")}
            </a>
          </div>
        </header>

        <div className="py-10">
          <Markdown
            content={body}
            packageSlug={packageSlug}
            docSlug={slug}
            locale={locale}
          />
        </div>

        <DocsPager pages={pages} currentSlug={slug} overviewLabel={t("overviewNav")} />
      </article>

      <div className="hidden w-[200px] shrink-0 xl:block">
        <DocsOnThisPage headings={headings} />
      </div>
    </div>
  );
}