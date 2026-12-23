import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { preload } from "react-dom";
import { CliProvider } from "@/components/cli/cli-context";
import { Presets } from "@/components/cli/presets";
import { AddLater, Doctor, ForAgents, Standards } from "@/components/cli/sections";
import { Workbench } from "@/components/cli/workbench";
import { Link } from "@/i18n/navigation";
import { cliRules } from "@/lib/cli/server";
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
  const messages = Object.fromEntries(
    Object.entries(await getMessages()).filter(
      ([name]) => name === "common" || name.startsWith("cli"),
    ),
  );
  preload("/cli-source.json", { as: "fetch", crossOrigin: "anonymous" });

  return (
    <NextIntlClientProvider messages={messages}>
      <CliProvider rules={cliRules()}>
        <header className="mx-auto w-full max-w-[1400px] px-5 pb-6 pt-8 md:px-8 lg:pt-10">
          <h1 className="type-display-l text-foreground">{t("title")}</h1>
          <p className="mt-3 max-w-[68ch] text-base leading-relaxed text-muted">
            {t("lede")}{" "}
            <Link href="/docs/cli" className="text-[var(--accent-text)] hover:underline">
              {t("docsLink")}
            </Link>
          </p>
          <div className="mt-5">
            <Presets />
          </div>
        </header>
        <Workbench />
        <AddLater />
        <Doctor />
        <Standards />
        <ForAgents />
      </CliProvider>
    </NextIntlClientProvider>
  );
}
