import { getTranslations, setRequestLocale } from "next-intl/server";
import { CliConfigurator } from "@/components/cli/cli-configurator";
import { PageHeader } from "@/components/ui/page-header";
import { Section } from "@/components/ui/section";
import { Link } from "@/i18n/navigation";
import { localizedMetadata } from "@/lib/seo";

type CliPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: CliPageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "cli" });
  return localizedMetadata({
    locale,
    path: "cli",
    title: t("metaTitle"),
    description: t("metaDescription"),
  });
}

export default async function CliPage({ params }: CliPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("cli");

  return (
    <>
      <div className="pt-10">
        <PageHeader
          size="xl"
          label={t("label")}
          title={t("title")}
          lede={t("lede")}
          meta={
            <Link href="/docs/cli" className="text-[var(--accent-text)] hover:underline">
              {t("docsLink")}
            </Link>
          }
        />
      </div>
      <Section>
        <CliConfigurator />
      </Section>
    </>
  );
}
