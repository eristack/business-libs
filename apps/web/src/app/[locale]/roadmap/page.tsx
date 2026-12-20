import { getTranslations, setRequestLocale } from "next-intl/server";
import { RoadmapOpenWork } from "@/components/roadmap/roadmap-open-work";
import { RoadmapPrinciples } from "@/components/roadmap/roadmap-principles";
import { Container } from "@/components/ui/container";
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
      <header className="border-b border-border py-12 sm:py-16">
        <Container className="max-w-3xl">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {t("title")}
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">{t("subtitle")}</p>
        </Container>
      </header>

      <section className="py-12 sm:py-16">
        <Container className="max-w-3xl">
          <h2 className="text-xl font-semibold text-foreground">
            {t("principlesHeading")}
          </h2>
          <div className="mt-6">
            <RoadmapPrinciples />
          </div>
        </Container>
      </section>

      <section className="border-t border-border bg-surface-raised/50 py-12 sm:py-16">
        <Container className="max-w-3xl">
          <h2 className="text-xl font-semibold text-foreground">
            {t("openWorkHeading")}
          </h2>
          <div className="mt-6">
            <RoadmapOpenWork />
          </div>
        </Container>
      </section>
    </>
  );
}