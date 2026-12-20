import { getTranslations, setRequestLocale } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Section } from "@/components/ui/section";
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
      <PageHeader
        title={t("title")}
        lede={t("body")}
        size="l"
        className="pt-12 lg:pt-16"
      />
      <Section strong={false}>
        <Button asChild variant="outline">
          <Link href="/community">{t("cta")}</Link>
        </Button>
      </Section>
    </>
  );
}