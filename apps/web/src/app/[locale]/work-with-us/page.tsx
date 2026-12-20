import { getTranslations, setRequestLocale } from "next-intl/server";
import { HowEngagement } from "@/components/work/how-engagement";
import { WhatEristaBuilds } from "@/components/work/what-erista-builds";
import { WhyTrust } from "@/components/work/why-trust";
import { WorkClosing } from "@/components/work/work-closing";
import { PageHeader } from "@/components/ui/page-header";
import { Section } from "@/components/ui/section";
import { localizedMetadata } from "@/lib/seo";

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "work" });
  return localizedMetadata({
    locale,
    path: "work-with-us",
    title: t("metaTitle"),
    description: t("metaDescription"),
  });
}

export default async function WorkWithUsPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("work");

  return (
    <>
      <PageHeader
        title={t("title")}
        lede={t("subtitle")}
        size="xl"
        className="pt-12 lg:pt-16"
      />
      <Section label={t("sectionBuilds")}>
        <WhatEristaBuilds />
      </Section>
      <Section label={t("sectionEngagement")} strong={false}>
        <HowEngagement />
      </Section>
      <Section label={t("sectionTrust")}>
        <WhyTrust />
      </Section>
      <WorkClosing />
    </>
  );
}