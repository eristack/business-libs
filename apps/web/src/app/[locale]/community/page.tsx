import { getTranslations, setRequestLocale } from "next-intl/server";
import { CommunitySupportSection } from "@/components/community/support-section";
import { MerchTeaser } from "@/components/community/merch-teaser";
import { WaysToHelp } from "@/components/community/ways-to-help";
import { WhoBehind } from "@/components/community/who-behind";
import { PageHeader } from "@/components/ui/page-header";
import { Section } from "@/components/ui/section";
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
      <PageHeader
        title={t("title")}
        lede={t("subtitle")}
        size="l"
        className="pt-12 lg:pt-16"
      />
      <Section label={t("sectionWays")}>
        <WaysToHelp />
      </Section>
      <Section label={t("sectionBehind")} strong={false}>
        <WhoBehind />
      </Section>
      <Section label={t("sectionSupport")}>
        <CommunitySupportSection />
        <div className="mt-10">
          <MerchTeaser />
        </div>
      </Section>
    </>
  );
}