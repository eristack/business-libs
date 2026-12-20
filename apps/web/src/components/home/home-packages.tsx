import { getTranslations } from "next-intl/server";
import { Section } from "@/components/ui/section";
import {
  Table,
  TCell,
  THead,
  THeaderCell,
  TRow,
} from "@/components/ui/data-table";
import { Link } from "@/i18n/navigation";
import { siteData } from "@/lib/site-data";

export async function HomePackages() {
  const t = await getTranslations("home.packages");
  const label = await getTranslations("home.sections");
  const count = siteData.stats.packages;

  return (
    <Section label={label("packages")}>
      <h2 className="type-display-m text-foreground">{t("title", { packages: count })}</h2>
      <div className="mt-8 min-w-0">
        <Table>
          <THead>
            <TRow>
              <THeaderCell>{t("colPackage")}</THeaderCell>
              <THeaderCell>{t("colDescription")}</THeaderCell>
              <THeaderCell className="text-right">{t("colVersion")}</THeaderCell>
              <THeaderCell className="text-right">{t("colEntryPoints")}</THeaderCell>
              <THeaderCell className="w-10" aria-hidden />
            </TRow>
          </THead>
          <tbody>
            {siteData.packages.map((pkg) => (
              <TRow key={pkg.slug} href={`/docs/${pkg.slug}`}>
                <TCell>
                  <Link
                    href={`/docs/${pkg.slug}`}
                    className="type-data text-foreground group-hover:underline"
                  >
                    {pkg.name}
                  </Link>
                </TCell>
                <TCell className="text-muted">{pkg.description}</TCell>
                <TCell priority="low" className="type-data text-right text-muted">
                  {pkg.version}
                </TCell>
                <TCell priority="low" className="type-data text-right text-muted">
                  {pkg.subpaths.length}
                </TCell>
                <TCell className="type-data text-right text-muted" aria-hidden>
                  →
                </TCell>
              </TRow>
            ))}
          </tbody>
        </Table>
      </div>
    </Section>
  );
}