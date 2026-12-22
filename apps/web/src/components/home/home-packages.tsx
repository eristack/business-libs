import { getTranslations } from "next-intl/server";
import { Section } from "@/components/ui/section";
import { LayerChip } from "@/components/ui/layer-chip";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { libraryPackages } from "@/lib/site-data";
import { PackageVersion } from "@/components/ui/package-version";

export async function HomePackages() {
  const t = await getTranslations("home.packages");
  const label = await getTranslations("home.sections");
  const tc = await getTranslations("common");
  const packages = libraryPackages();
  const count = packages.length;

  return (
    <Section label={label("packages")}>
      <h2 className="type-display-l text-foreground">{t("title", { packages: count })}</h2>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {packages.map((pkg) => (
          <li key={pkg.slug}>
            <Link href={`/docs/${pkg.slug}`} className="block h-full no-underline">
              <Card className="h-full transition-colors hover:border-[var(--brand-primary-action)]/40">
                <CardHeader className="gap-3 p-5 pb-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <LayerChip pkg={pkg} />
                    <PackageVersion version={pkg.version} newLabel={tc("packageNew")} />
                  </div>
                  <CardTitle className="text-base text-foreground">{pkg.name}</CardTitle>
                </CardHeader>
                <CardContent className="p-5 pt-2">
                  <CardDescription className="line-clamp-3 text-[15px] leading-relaxed">
                    {pkg.description}
                  </CardDescription>
                  <p className="mt-3 type-data text-muted">
                    {t("colEntryPoints")}: {pkg.subpaths.length}
                  </p>
                </CardContent>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}