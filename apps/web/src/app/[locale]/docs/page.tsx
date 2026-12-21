import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageHeader } from "@/components/ui/page-header";
import { Container } from "@/components/ui/container";
import { Link } from "@/i18n/navigation";
import { getDocPackages } from "@/lib/docs";
import { localizedMetadata } from "@/lib/seo";
import { getPackageRelease } from "@/lib/package-meta";
import {
  getPackage,
  packageDisplayTitle,
} from "@/lib/site-data";
import { LayerChip } from "@/components/ui/layer-chip";
import { DocsHubSpotlight } from "@/components/docs/docs-hub-spotlight";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PackageVersion } from "@/components/ui/package-version";

type DocsHubPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: DocsHubPageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "docsMeta" });
  return localizedMetadata({
    locale,
    path: "docs",
    title: t("hubTitle"),
    description: t("hubDescription"),
  });
}

export default async function DocsHubPage({ params }: DocsHubPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("docsHub");
  const tc = await getTranslations("common");
  const docPackages = getDocPackages();

  return (
    <>
      <PageHeader
        label={t("label")}
        title={t("title")}
        lede={t("lede")}
        size="xl"
      />

      <DocsHubSpotlight />

      <section className="pb-16">
        <Container>
          {docPackages.length === 0 ? (
            <p className="text-muted">{t("empty")}</p>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {docPackages.map((pkg) => {
                const sitePkg = getPackage(pkg.slug)!;
                const release = getPackageRelease(sitePkg);
                const title = packageDisplayTitle(pkg);
                const subLibraries = (sitePkg.nav ?? []).filter(
                  (group) => group.folder !== null,
                );

                return (
                  <li key={pkg.slug}>
                    <Card className="flex h-full flex-col transition-colors hover:border-[var(--brand-primary-action)]/40">
                      <CardHeader className="gap-3 p-5 pb-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <LayerChip pkg={sitePkg} />
                          <PackageVersion version={release.version} newLabel={tc("packageNew")} />
                        </div>
                        <CardTitle className="text-base">
                          <Link
                            href={`/docs/${pkg.slug}`}
                            className="text-foreground no-underline hover:text-[var(--accent-text)]"
                          >
                            {title}
                          </Link>
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="flex flex-1 flex-col p-5 pt-2">
                        <p className="text-[15px] leading-relaxed text-muted">
                          {pkg.description}
                        </p>
                        {subLibraries.length > 0 ? (
                          <p className="mt-3 flex flex-wrap gap-2">
                            {subLibraries.map((group) => {
                              const indexSlug = group.pages.includes(group.folder!)
                                ? group.folder!
                                : group.pages[0]!;
                              return (
                                <Link
                                  key={group.folder}
                                  href={`/docs/${pkg.slug}/${indexSlug}`}
                                  className="text-xs text-[var(--accent-text)] hover:underline"
                                >
                                  {group.label}
                                </Link>
                              );
                            })}
                          </p>
                        ) : null}
                        <p className="mt-auto pt-4 type-data text-muted">
                          {t("pages", { count: pkg.pages.length })}
                          <span aria-hidden> · </span>
                          <a
                            href={release.npmHref}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[var(--accent-text)] hover:underline"
                          >
                            {t("npm")}
                          </a>
                        </p>
                      </CardContent>
                    </Card>
                  </li>
                );
              })}
            </ul>
          )}
        </Container>
      </section>
    </>
  );
}