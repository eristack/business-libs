import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { LedgerStrip } from "@/components/ui/ledger-strip";
import { Specimen } from "@/components/ui/specimen";
import {
  Table,
  TCell,
  THead,
  THeaderCell,
  TRow,
} from "@/components/ui/data-table";
import { Link } from "@/i18n/navigation";
import { siteData } from "@/lib/site-data";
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
  const { packages, subpaths, docPages, skills } = siteData.stats;

  return (
    <section className="rule-strong ledger-ruling py-12 lg:py-[4.5rem]">
      <Container>
        <p className="section-label">{th("eyebrow")}</p>
        <h1 className="type-display-xl mt-4 max-w-[min(100%,56rem)] text-foreground lg:col-span-9">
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
        <div className="mt-10 grid gap-8 lg:mt-12 lg:grid-cols-12 lg:gap-10">
          <div className="min-w-0 lg:col-span-7">
            <Specimen
              code={MONEY_EXAMPLE}
              lang="ts"
              caption={th("specimenCaption")}
            />
          </div>
          <div className="min-w-0 lg:col-span-5">
            <p className="type-label mb-3">{tr("caption")}</p>
            <Table>
              <THead>
                <TRow>
                  <THeaderCell>{tr("line")}</THeaderCell>
                  <THeaderCell className="text-right">{tr("usd")}</THeaderCell>
                </TRow>
              </THead>
              <tbody>
                <TRow>
                  <TCell>{tr("net")}</TCell>
                  <TCell className="type-data text-right">120.00</TCell>
                </TRow>
                <TRow>
                  <TCell>{tr("tax")}</TCell>
                  <TCell className="type-data text-right">13.20</TCell>
                </TRow>
                <TRow>
                  <TCell className="font-semibold text-foreground">
                    {tr("total")}
                  </TCell>
                  <TCell className="type-data text-right font-semibold text-foreground">
                    133.20
                  </TCell>
                </TRow>
                <TRow>
                  <TCell>{tr("allocate")}</TCell>
                  <TCell className="type-data text-right">
                    44.40 + 44.40 + 44.40
                  </TCell>
                </TRow>
              </tbody>
            </Table>
          </div>
        </div>
      </Container>
    </section>
  );
}