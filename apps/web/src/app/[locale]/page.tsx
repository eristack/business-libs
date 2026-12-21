import { getTranslations, setRequestLocale } from "next-intl/server";
import { HomeAgents } from "@/components/home/home-agents";
import { HomeClosingBand } from "@/components/home/home-closing-band";
import { HomeDesignTargets } from "@/components/home/home-design-targets";
import { HomeHero } from "@/components/home/home-hero";
import { HomePackages } from "@/components/home/home-packages";
import { HomeProblem } from "@/components/home/home-problem";
import { HomeSchemaOnce } from "@/components/home/home-schema-once";
import { localizedMetadata } from "@/lib/seo";

type HomePageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: HomePageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });
  return localizedMetadata({
    locale,
    path: "",
    title: t("homeTitle"),
    description: t("homeDescription"),
  });
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <>
      <HomeHero />
      <HomeProblem />
      <HomeSchemaOnce />
      <HomeDesignTargets />
      <HomePackages />
      <HomeAgents />
      <HomeClosingBand />
    </>
  );
}