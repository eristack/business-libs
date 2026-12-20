import { getTranslations, setRequestLocale } from "next-intl/server";
import { HomeClosingBand } from "@/components/home/home-closing-band";
import { PhilosophyTenets } from "@/components/philosophy/philosophy-tenets";
import { PhilosophyTradeoffs } from "@/components/philosophy/philosophy-tradeoffs";
import { PageHeader } from "@/components/ui/page-header";
import { localizedMetadata } from "@/lib/seo";

type PhilosophyPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: PhilosophyPageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return localizedMetadata({
    locale,
    path: "philosophy",
    title: t("philosophyTitle"),
    description: t("philosophyDescription"),
  });
}

export default async function PhilosophyPage({ params }: PhilosophyPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("philosophy");

  return (
    <>
      <div className="pt-10">
        <PageHeader size="xl" title={t("title")} lede={t("intro")} />
      </div>
      <PhilosophyTenets />
      <PhilosophyTradeoffs />
      <HomeClosingBand />
    </>
  );
}