import { getTranslations } from "next-intl/server";
import { Markdown, stripDuplicateLeadingH1 } from "@/components/markdown";
import { DocsBreadcrumbs } from "@/components/docs/docs-breadcrumbs";
import { DocsPackageSpotlight } from "@/components/docs/docs-package-spotlight";
import { DocsOnThisPage } from "@/components/docs/docs-on-this-page";
import { DocsPager } from "@/components/docs/docs-pager";
import { Specimen } from "@/components/ui/specimen";
import {
  Table,
  TCell,
  THead,
  THeaderCell,
  TRow,
} from "@/components/ui/data-table";
import { Link } from "@/i18n/navigation";
import type { AppLocale } from "@/i18n/routing";
import {
  docSourcePath,
  extractDocHeadings,
  type DocMeta,
  type DocPackageSlug,
} from "@/lib/docs";
import { getPackageRelease } from "@/lib/package-meta";
import { mdAlternateUrl } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";
import {
  docsFor,
  getPackage,
  packageDisplayTitle,
  type SiteNavGroup,
} from "@/lib/site-data";
import { packageVersionForMeta } from "@/components/ui/package-version";

type DocsPackageIndexProps = {
  locale: AppLocale;
  packageSlug: DocPackageSlug;
  title: string;
  description?: string;
  content: string;
  pages: DocMeta[];
  nav: SiteNavGroup[];
};

export async function DocsPackageIndex({
  locale,
  packageSlug,
  title,
  description,
  content,
  pages,
  nav,
}: DocsPackageIndexProps) {
  const t = await getTranslations("docsArticle");
  const tp = await getTranslations("docsPackage");
  const tc = await getTranslations("common");
  const pkg = getPackage(packageSlug)!;
  const release = getPackageRelease(pkg);
  const body = stripDuplicateLeadingH1(content, title);
  const headings = extractDocHeadings(body);
  const sourcePath = docSourcePath(packageSlug, "index");
  const sourceUrl = `${siteConfig.github}/blob/main/${sourcePath}`;
  const mdUrl = mdAlternateUrl(packageSlug, "index");
  const installLine = `pnpm add ${pkg.name}`;
  const folderGroups = nav.filter((group) => group.folder !== null);
  const docPages = docsFor(packageSlug);
  const packageTitle = packageDisplayTitle(pkg);

  return (
    <div className="flex min-w-0 flex-col gap-10 xl:flex-row xl:items-start xl:gap-12">
      <article className="min-w-0 flex-1 max-w-[68ch]">
        <DocsBreadcrumbs
          items={[
            { href: "/docs", label: t("breadcrumbDocs") },
            { label: packageTitle },
          ]}
          className="mb-6"
        />

        <header className="border-b border-border pb-8">
          <h1 className="type-display-xl text-foreground">{packageTitle}</h1>
          {description ? (
            <p className="mt-4 max-w-[56ch] text-lg leading-[1.55] text-muted">
              {description}
            </p>
          ) : null}
          <div className="mt-6 type-data flex flex-wrap items-center gap-x-4 gap-y-2 text-muted">
            <span>
              {tp("metaVersion", {
                version: packageVersionForMeta(release.version, tc("packageNew")),
              })}
            </span>
            <span aria-hidden>·</span>
            <span>{tp("metaPages", { count: pkg.docPages.length })}</span>
            {pkg.skills.length > 0 ? (
              <>
                <span aria-hidden>·</span>
                <span>{tp("metaSkills", { count: pkg.skills.length })}</span>
              </>
            ) : null}
            <span aria-hidden>·</span>
            <a
              href={release.npmHref}
              target="_blank"
              rel="noreferrer"
              className="text-[var(--brand-primary)] hover:underline"
            >
              npm
            </a>
            <span aria-hidden>·</span>
            <a
              href={`${siteConfig.github}/tree/main/${pkg.directory}`}
              target="_blank"
              rel="noreferrer"
              className="text-[var(--brand-primary)] hover:underline"
            >
              GitHub
            </a>
          </div>
        </header>

        <Specimen
          code={installLine}
          lang="bash"
          caption={tp("installCaption")}
          copy
          className="mt-10"
        />

        <DocsPackageSpotlight packageSlug={packageSlug} />

        {folderGroups.length > 0 ? (
          <section className="mt-12">
            <h2 className="type-title text-foreground">{tp("subLibrariesTitle")}</h2>
            <div className="mt-4">
              <Table>
                <THead>
                  <tr>
                    <THeaderCell>{tp("tableName")}</THeaderCell>
                    <THeaderCell>{tp("tableGuide")}</THeaderCell>
                    <THeaderCell className="text-right">{tp("tablePages")}</THeaderCell>
                  </tr>
                </THead>
                <tbody>
                  {folderGroups.map((group) => {
                    const indexSlug = group.pages.includes(group.folder!)
                      ? group.folder!
                      : group.pages[0]!;
                    const page = docPages.find((item) => item.slug === indexSlug);
                    const pageCount = group.pages.length;
                    return (
                      <TRow key={group.folder}>
                        <TCell>
                          <Link
                            href={`/docs/${packageSlug}/${indexSlug}`}
                            className="font-mono text-sm text-foreground hover:underline"
                          >
                            {group.label}
                          </Link>
                        </TCell>
                        <TCell priority="low">
                          <Link href={`/docs/${packageSlug}/${indexSlug}`} className="block">
                            {page?.title ? (
                              <span className="text-foreground">{page.title}</span>
                            ) : null}
                            {page?.description ? (
                              <span className="mt-0.5 block text-sm text-muted">
                                {page.description}
                              </span>
                            ) : null}
                          </Link>
                        </TCell>
                        <TCell className="text-right type-data text-muted">
                          {pageCount}
                        </TCell>
                      </TRow>
                    );
                  })}
                </tbody>
              </Table>
            </div>
          </section>
        ) : null}

        <div className="mt-12 border-t border-border pt-10">
          <Markdown
            content={body}
            packageSlug={packageSlug}
            docSlug="index"
            locale={locale}
          />
        </div>

        <div className="mt-8 flex flex-wrap gap-x-4 gap-y-2 type-label">
          <a
            href={sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="text-[var(--brand-primary)] hover:underline"
          >
            {t("editGitHub")}
          </a>
          <a
            href={mdUrl}
            className="text-[var(--brand-primary)] hover:underline"
          >
            {t("viewMarkdown")}
          </a>
        </div>

        <DocsPager pages={pages} currentSlug="index" overviewLabel={t("overviewNav")} />
      </article>

      <div className="hidden w-[200px] shrink-0 xl:block">
        <DocsOnThisPage headings={headings} />
      </div>
    </div>
  );
}