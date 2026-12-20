import { getTranslations, setRequestLocale } from "next-intl/server";
import { HowEngagement } from "@/components/work/how-engagement";
import { WhatEristaBuilds } from "@/components/work/what-erista-builds";
import { WhyTrust } from "@/components/work/why-trust";
import { WorkClosing } from "@/components/work/work-closing";
import { Container } from "@/components/ui/container";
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
            {t("buildsHeading")}
          </h2>
          <div className="mt-6">
            <WhatEristaBuilds />
          </div>
        </Container>
      </section>

      <section className="border-t border-border bg-surface-raised/50 py-12 sm:py-16">
        <Container className="max-w-4xl">
          <h2 className="text-xl font-semibold text-foreground">
            {t("engagementHeading")}
          </h2>
          <div className="mt-6">
            <HowEngagement />
          </div>
        </Container>
      </section>

      <section className="py-12 sm:py-16">
        <Container className="max-w-3xl">
          <h2 className="text-xl font-semibold text-foreground">
            {t("trustHeading")}
          </h2>
          <div className="mt-6">
            <WhyTrust />
          </div>
        </Container>
      </section>

      <section className="border-t border-border py-12 sm:py-16">
        <Container className="max-w-3xl">
          <WorkClosing />
        </Container>
      </section>
    </>
  );
}