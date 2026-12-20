import { getTranslations, setRequestLocale } from "next-intl/server";
import { CommunitySupportSection } from "@/components/community/support-section";
import { MerchTeaser } from "@/components/community/merch-teaser";
import { WaysToHelp } from "@/components/community/ways-to-help";
import { WhoBehind } from "@/components/community/who-behind";
import { Container } from "@/components/ui/container";
import { localizedMetadata } from "@/lib/seo";

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "community" });
  return localizedMetadata({
    locale,
    path: "community",
    title: t("metaTitle"),
    description: t("metaDescription"),
  });
}

export default async function CommunityPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("community");

  return (
    <>
      <header className="border-b border-border py-12 sm:py-16">
        <Container className="max-w-3xl">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {t("title")}
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">{t("subtitle")}</p>
        </Container>
      </header>

      <section className="py-12 sm:py-16">
        <Container className="max-w-4xl">
          <h2 className="text-xl font-semibold text-foreground">
            {t("waysHeading")}
          </h2>
          <div className="mt-6">
            <WaysToHelp />
          </div>
        </Container>
      </section>

      <section className="border-t border-border bg-surface-raised/50 py-12 sm:py-16">
        <Container className="max-w-4xl">
          <h2 className="text-xl font-semibold text-foreground">
            {t("behindHeading")}
          </h2>
          <div className="mt-6">
            <WhoBehind />
          </div>
        </Container>
      </section>

      <section className="py-12 sm:py-16">
        <Container className="max-w-5xl">
          <h2 className="text-xl font-semibold text-foreground">
            {t("supportHeading")}
          </h2>
          <div className="mt-6">
            <CommunitySupportSection />
          </div>
          <div className="mt-12">
            <MerchTeaser />
          </div>
        </Container>
      </section>
    </>
  );
}