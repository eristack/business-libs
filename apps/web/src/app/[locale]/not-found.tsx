import { getTranslations } from "next-intl/server";
import { LedgerErrorPage } from "@/components/ledger-error-page";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export default async function LocaleNotFound() {
  const t = await getTranslations("notFound");

  return (
    <LedgerErrorPage
      display={t("display")}
      body={t("body")}
      actions={
        <>
          <Button variant="link" size="md" asChild>
            <Link href="/">{t("goHome")}</Link>
          </Button>
          <Button variant="link" size="md" asChild>
            <Link href="/docs">{t("viewDocs")}</Link>
          </Button>
        </>
      }
    />
  );
}