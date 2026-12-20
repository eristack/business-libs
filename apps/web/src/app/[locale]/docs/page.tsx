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
  const docPackages = getDocPackages();

  return (
    <>
      <PageHeader
        label={t("label")}
        title={t("title")}
        lede={t("lede")}
        size="xl"
      />

      <section className="pb-16">
        <Container>
          {docPackages.length === 0 ? (
            <p className="text-muted">{t("empty")}</p>
          ) : (
            <div className="border-t border-rule">
              {docPackages.map((pkg) => {
                const sitePkg = getPackage(pkg.slug)!;
                const release = getPackageRelease(sitePkg);
                const subLibraries = (sitePkg.nav ?? []).filter(
                  (group) => group.folder !== null,
                );
                const title = packageDisplayTitle(pkg);

                return (
                  <div
                    key={pkg.slug}
                    className="grid grid-cols-1 gap-4 border-b border-border py-8 md:grid-cols-12 md:gap-6"
                  >
                    <div className="min-w-0 md:col-span-3">
                      <Link
                        href={`/docs/${pkg.slug}`}
                        className="group block hover:underline"
                      >
                        <h2 className="type-display-m font-serif text-foreground">
                          {title}
                        </h2>
                      </Link>
                      <p className="mt-2 type-data text-muted">
                        v{release.version}
                      </p>
                    </div>
                    <div className="min-w-0 md:col-span-6">
                      <p className="text-[15px] leading-relaxed text-foreground">
                        {pkg.description}
                      </p>
                      {subLibraries.length > 0 ? (
                        <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1">
                          {subLibraries.map((group) => {
                            const indexSlug = group.pages.includes(
                              group.folder!,
                            )
                              ? group.folder!
                              : group.pages[0]!;
                            return (
                              <Link
                                key={group.folder}
                                href={`/docs/${pkg.slug}/${indexSlug}`}
                                className="font-mono text-[13px] text-[var(--brand-primary)] hover:underline"
                              >
                                {group.label}
                              </Link>
                            );
                          })}
                        </p>
                      ) : null}
                    </div>
                    <div className="type-data flex flex-wrap items-start gap-x-3 text-muted md:col-span-3 md:justify-end md:text-right">
                      <span>{t("pages", { count: pkg.pages.length })}</span>
                      <span aria-hidden>·</span>
                      <a
                        href={release.npmHref}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[var(--brand-primary)] hover:underline"
                      >
                        {t("npm")}
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Container>
      </section>
    </>
  );
}