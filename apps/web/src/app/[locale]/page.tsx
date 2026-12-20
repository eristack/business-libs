import { getTranslations, setRequestLocale } from "next-intl/server";
import { HomeAgents } from "@/components/home/home-agents";
import { HomeClosing } from "@/components/home/home-closing";
import { HomeDesignTargets } from "@/components/home/home-design-targets";
import { HomeHero } from "@/components/home/home-hero";
import { HomePackages } from "@/components/home/home-packages";
import { HomeProblem } from "@/components/home/home-problem";
import { HomeProofStrip } from "@/components/home/home-proof-strip";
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
      <HomeProofStrip />
      <HomeProblem />
      <HomeDesignTargets />
      <HomePackages />
      <HomeAgents />
      <HomeClosing />
    </>
  );
}