import { getTranslations } from "next-intl/server";
import { ContactCta } from "@/components/contact-cta";
import { Container } from "@/components/ui/container";

export async function PhilosophyWorkWith() {
  const t = await getTranslations("home.closing.workWith");

  return (
    <section className="border-t border-border py-12 sm:py-16">
      <Container>
        <h2 className="text-xl font-semibold text-foreground">{t("title")}</h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">{t("body")}</p>
        <div className="mt-6">
          <ContactCta className="h-11 px-6 text-base" />
        </div>
      </Container>
    </section>
  );
}