import { getTranslations, setRequestLocale } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Link } from "@/i18n/navigation";
import { localizedMetadata } from "@/lib/seo";

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "merch" });
  return {
    ...localizedMetadata({
      locale,
      path: "merch",
      title: t("metaTitle"),
      description: t("metaDescription"),
    }),
    robots: { index: false, follow: true },
  };
}

export default async function MerchPage({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("merch");

  return (
    <>
      <header className="border-b border-border py-12 sm:py-16">
        <Container>
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {t("title")}
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">{t("body")}</p>
        </Container>
      </header>

      <section className="py-12 sm:py-16">
        <Container>
          <Button asChild size="lg">
            <Link href="/community">{t("cta")}</Link>
          </Button>
        </Container>
      </section>
    </>
  );
}