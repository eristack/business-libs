import { getTranslations } from "next-intl/server";
import { LedgerErrorPage } from "@/components/ledger-error-page";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

export default async function RootNotFound() {
  const t = await getTranslations({ locale: routing.defaultLocale, namespace: "notFound" });

  return (
    <div className="min-h-dvh bg-background text-foreground antialiased">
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
    </div>
  );
}