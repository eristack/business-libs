import { getTranslations } from "next-intl/server";
import { ContactCta } from "@/components/contact-cta";
import { Section } from "@/components/ui/section";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";

export async function HomeClosingBand() {
  const t = await getTranslations("home.closing");

  return (
    <Section label={t("sectionLabel")} tone="inverted">
      <h2 className="type-display-l max-w-[54rem]">{t("title")}</h2>
      <div className="mt-8 flex flex-col flex-wrap items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
        <ContactCta size="md" />
        <Button asChild variant="link" className="text-band-fg decoration-band-fg/40">
          <Link href="/community">{t("sponsorLink")}</Link>
        </Button>
      </div>
    </Section>
  );
}