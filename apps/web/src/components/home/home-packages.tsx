import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { Link } from "@/i18n/navigation";
import { siteData } from "@/lib/site-data";

export async function HomePackages() {
  const t = await getTranslations("home.packages");
  const count = siteData.stats.packages;

  return (
    <section className="border-b border-border py-12 sm:py-16">
      <Container>
        <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {t("title", { packages: count })}
        </h2>
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {siteData.packages.map((pkg) => (
            <li key={pkg.slug}>
              <Link
                href={`/docs/${pkg.slug}`}
                className="block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Card className="h-full transition-colors hover:border-primary/30 hover:bg-accent/30">
                  <CardHeader>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <CardTitle className="font-mono text-sm font-semibold">
                        {pkg.name}
                      </CardTitle>
                      <Badge variant="outline">{pkg.version}</Badge>
                    </div>
                    <CardDescription className="line-clamp-3 text-[15px] leading-relaxed">
                      {pkg.description}
                    </CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}