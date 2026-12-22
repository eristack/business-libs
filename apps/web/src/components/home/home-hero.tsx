import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { LedgerStrip } from "@/components/ui/ledger-strip";
import { Specimen } from "@/components/ui/specimen";
import { Link } from "@/i18n/navigation";
import { libraryPackages, siteData } from "@/lib/site-data";
import { siteConfig } from "@/lib/site-config";

const MONEY_EXAMPLE = `import { Money, Rounding } from "@eristack/primitives/money";

const net = Money.of("120.00", "USD");
const tax = net
  .percentOf("11")
  .with(Rounding.currencyDefault());
const total = Money.sum([net, tax]);

total.toString(); // "133.2 USD"`;

export async function HomeHero() {
  const t = await getTranslations("home");
  const th = await getTranslations("home.hero");
  const tr = await getTranslations("home.hero.result");
  const { subpaths, docPages, skills } = siteData.stats;
  const packages = libraryPackages().length;

  return (
    <section className="stack-grid py-12 lg:py-24">
      <Container>
        <p className="section-eyebrow">{th("eyebrow")}</p>
        <h1 className="type-display-xl mt-4 max-w-[min(100%,56rem)] text-foreground">
          {th("title")}
        </h1>
        <p className="mt-5 max-w-[56ch] text-lg leading-[1.55] text-muted">
          {th("subtitle", { packages, subpaths })}
        </p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Button asChild>
            <Link href="/docs">{th("getStarted")}</Link>
          </Button>
          <Button asChild variant="outline">
            <a href={siteConfig.github} target="_blank" rel="noreferrer">
              {th("viewGithub")}
            </a>
          </Button>
        </div>
        <div className="mt-10">
          <LedgerStrip
            items={[
              { value: String(packages), label: t("proof.packages") },
              { value: String(subpaths), label: t("proof.entryPoints") },
              { value: String(docPages), label: t("proof.docPages") },
              { value: String(skills), label: t("proof.skills") },
            ]}
          />
        </div>
        <div className="mt-12 grid gap-8 lg:grid-cols-12 lg:gap-10">
          <div className="min-w-0 lg:col-span-7">
            <Specimen
              code={MONEY_EXAMPLE}
              lang="ts"
              caption={th("specimenCaption")}
            />
          </div>
          <div className="min-w-0 lg:col-span-5">
            <div className="receipt-panel">
              <p className="mb-4 text-sm text-muted">{tr("caption")}</p>
              <dl className="space-y-3 text-[15px]">
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">{tr("net")}</dt>
                  <dd className="type-data text-foreground">120.00</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">{tr("tax")}</dt>
                  <dd className="type-data text-foreground">13.20</dd>
                </div>
                <div className="flex justify-between gap-4 border-t border-border pt-3 font-semibold text-foreground">
                  <dt>{tr("total")}</dt>
                  <dd className="type-data">133.20</dd>
                </div>
                <div className="flex justify-between gap-4 text-sm">
                  <dt className="text-muted">{tr("allocate")}</dt>
                  <dd className="type-data text-right text-muted">
                    44.40 + 44.40 + 44.40
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}