import { getTranslations } from "next-intl/server";
import { ContactCta } from "@/components/contact-cta";
import { siteConfig } from "@/lib/site-config";

export async function WorkClosing() {
  const t = await getTranslations("work.closing");

  return (
    <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
      <ContactCta className="h-11 px-6 text-base" />
      <a
        href={siteConfig.erista}
        className="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        target="_blank"
        rel="noreferrer"
      >
        {t("eristaLink")}
      </a>
    </div>
  );
}