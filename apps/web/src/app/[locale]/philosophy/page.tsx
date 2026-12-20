import { getTranslations, setRequestLocale } from "next-intl/server";
import { PhilosophyWorkWith } from "@/components/home/philosophy-work-with";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { localizedMetadata } from "@/lib/seo";

type PhilosophyPageProps = {
  params: Promise<{ locale: string }>;
};

const TENET_KEYS = ["one", "two", "three", "four"] as const;
const TRADEOFF_KEYS = ["opinionated", "early", "product"] as const;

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
      <header className="border-b border-border py-12 sm:py-16">
        <Container className="max-w-3xl">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {t("title")}
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">{t("intro")}</p>
        </Container>
      </header>

      <section className="py-12 sm:py-16">
        <Container className="max-w-3xl">
          <h2 className="sr-only">{t("tenetsHeading")}</h2>
          <ol className="flex flex-col gap-4">
            {TENET_KEYS.map((key, index) => (
              <li key={key}>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base sm:text-lg">
                      <span className="mr-2 font-mono text-primary">
                        {index + 1}.
                      </span>
                      {t(`tenets.${key}.title`)}
                    </CardTitle>
                    <CardDescription className="text-[15px] leading-relaxed">
                      {t(`tenets.${key}.body`)}
                    </CardDescription>
                  </CardHeader>
                </Card>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section className="border-t border-border bg-surface-raised/50 py-12 sm:py-16">
        <Container className="max-w-3xl">
          <h2 className="text-xl font-semibold text-foreground">
            {t("tradeoffsHeading")}
          </h2>
          <ul className="mt-6 flex flex-col gap-4">
            {TRADEOFF_KEYS.map((key) => (
              <li key={key}>
                <Card className="border-dashed">
                  <CardHeader>
                    <CardTitle className="text-base">
                      {t(`tradeoffs.${key}.title`)}
                    </CardTitle>
                    <CardDescription className="text-[15px] leading-relaxed">
                      {t(`tradeoffs.${key}.body`)}
                    </CardDescription>
                  </CardHeader>
                </Card>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <PhilosophyWorkWith />
    </>
  );
}