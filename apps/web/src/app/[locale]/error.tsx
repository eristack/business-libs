"use client";

import { useTranslations } from "next-intl";
import { LedgerErrorPage } from "@/components/ledger-error-page";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

type LocaleErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function LocaleError({ reset }: LocaleErrorProps) {
  const t = useTranslations("error");

  return (
    <LedgerErrorPage
      display={t("display")}
      body={t("body")}
      actions={
        <>
          <Button type="button" variant="link" size="md" onClick={() => reset()}>
            {t("retry")}
          </Button>
          <Button variant="link" size="md" asChild>
            <Link href="/">{t("goHome")}</Link>
          </Button>
        </>
      }
    />
  );
}