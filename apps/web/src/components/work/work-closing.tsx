import { getTranslations } from "next-intl/server";
import { ContactCta } from "@/components/contact-cta";
import { Section } from "@/components/ui/section";
import { siteConfig } from "@/lib/site-config";

export async function WorkClosing() {
  const t = await getTranslations("work.closing");

  return (
    <Section tone="inverted" strong={false}>
      <h2 className="type-display-l text-band-fg max-w-[20ch]">
        {t("title")}
      </h2>
      <div className="mt-8 flex flex-col items-start gap-6 sm:flex-row sm:items-center">
        <ContactCta size="md" />
        <a
          href={siteConfig.erista}
          className="type-data text-band-fg/80 hover:text-band-fg hover:underline"
          target="_blank"
          rel="noreferrer"
        >
          {t("eristaLink")} →
        </a>
      </div>
    </Section>
  );
}