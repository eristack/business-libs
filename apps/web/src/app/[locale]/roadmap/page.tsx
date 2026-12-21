import { getTranslations, setRequestLocale } from "next-intl/server";
import { RoadmapOpenWork } from "@/components/roadmap/roadmap-open-work";
import { RoadmapShipped } from "@/components/roadmap/roadmap-shipped";
import { RoadmapPrinciples } from "@/components/roadmap/roadmap-principles";
import { PageHeader } from "@/components/ui/page-header";
import { Section } from "@/components/ui/section";
import { localizedMetadata } from "@/lib/seo";

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "roadmap" });
  return localizedMetadata({
    locale,
    path: "roadmap",
    title: t("metaTitle"),
    description: t("metaDescription"),
  });
}

export default async function RoadmapPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("roadmap");

  return (
    <>
      <PageHeader
        title={t("title")}
        lede={t("subtitle")}
        size="l"
        className="pt-12 lg:pt-16"
      />
      <Section label={t("sectionPrinciples")}>
        <RoadmapPrinciples />
      </Section>
      <Section label={t("sectionShipped")}>
        <RoadmapShipped />
      </Section>
      <Section label={t("sectionOpenWork")}>
        <RoadmapOpenWork />
      </Section>
    </>
  );
}