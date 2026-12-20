import { getTranslations } from "next-intl/server";
import { CodeBlock } from "@/components/code-block";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Link } from "@/i18n/navigation";
import { siteData } from "@/lib/site-data";
import { siteConfig } from "@/lib/site-config";

const MONEY_EXAMPLE = `import { Money, Rounding } from "@eristack/primitives/money";

const net = Money.of("120.00", "USD");
const tax = net
  .percentOf("11")
  .with(Rounding.currencyDefault());
const total = Money.sum([net, tax]);

total.toString(); // "133.2 USD"
total.allocate(3); // three parts that add up to the cent`;

export async function HomeHero() {
  const t = await getTranslations("home.hero");
  const { packages, subpaths } = siteData.stats;

  return (
    <section className="border-b border-border py-12 sm:py-16 lg:py-20">
      <Container className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-12">
        <div>
          <p className="text-sm font-medium text-primary">{t("eyebrow")}</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl lg:text-[2.5rem] lg:leading-tight">
            {t("title")}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            {t("subtitle", { packages, subpaths })}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link href="/docs">{t("getStarted")}</Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <a href={siteConfig.github} target="_blank" rel="noreferrer">
                {t("viewGithub")}
              </a>
            </Button>
          </div>
        </div>
        <CodeBlock code={MONEY_EXAMPLE} lang="ts" label="money.ts" />
      </Container>
    </section>
  );
}