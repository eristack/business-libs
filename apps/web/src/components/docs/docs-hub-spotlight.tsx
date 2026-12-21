import { getTranslations } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { Link } from "@/i18n/navigation";
import { getPackageRelease } from "@/lib/package-meta";
import { getPackage, packageDisplayTitle } from "@/lib/site-data";
import { PackageVersion } from "@/components/ui/package-version";

export async function DocsHubSpotlight() {
  const t = await getTranslations("docsHub.spotlight");
  const tc = await getTranslations("common");
  const schemaPkg = getPackage("schema");
  const prismaPkg = getPackage("prisma");
  if (!schemaPkg || !prismaPkg) return null;

  const schemaRelease = getPackageRelease(schemaPkg);
  const prismaRelease = getPackageRelease(prismaPkg);

  const cards = [
    { pkg: schemaPkg, release: schemaRelease, href: "/docs/schema/getting-started" as const },
    { pkg: prismaPkg, release: prismaRelease, href: "/docs/prisma/getting-started" as const },
  ];

  return (
    <section className="pb-12">
      <Container>
      <div className="rounded-[var(--radius-card)] border border-[var(--brand-primary-action)]/25 bg-surface p-6 sm:p-8">
        <h2 className="type-title text-foreground">{t("title")}</h2>
        <p className="mt-3 max-w-[68ch] text-[15px] leading-relaxed text-muted">{t("body")}</p>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {cards.map(({ pkg, release, href }) => (
            <li key={pkg.slug}>
              <Card className="h-full transition-colors hover:border-[var(--brand-primary-action)]/40">
                <CardHeader className="gap-2 p-5 pb-0">
                  <PackageVersion version={release.version} newLabel={tc("packageNew")} />
                  <CardTitle className="text-base">
                    <Link
                      href={href}
                      className="text-foreground no-underline hover:text-[var(--accent-text)]"
                    >
                      {packageDisplayTitle(pkg)}
                    </Link>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-5 pt-2">
                  <p className="text-[15px] leading-relaxed text-muted">{pkg.description}</p>
                  <p className="mt-3">
                    <Link
                      href={`/docs/${pkg.slug}`}
                      className="text-sm text-[var(--accent-text)] hover:underline"
                    >
                      {t("overviewLink")}
                    </Link>
                  </p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      </div>
      </Container>
    </section>
  );
}