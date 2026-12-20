import { getTranslations } from "next-intl/server";
import { ContactCta } from "@/components/contact-cta";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Link } from "@/i18n/navigation";

export async function HomeClosing() {
  const t = await getTranslations("home.closing");

  return (
    <section className="py-12 sm:py-16">
      <Container>
        <div className="grid gap-10 md:grid-cols-2 md:gap-12">
          <div>
            <h2 className="text-xl font-semibold text-foreground">
              {t("useIt.title")}
            </h2>
            <p className="mt-2 text-muted-foreground">{t("useIt.body")}</p>
            <Button asChild className="mt-6" size="lg">
              <Link href="/docs">{t("useIt.button")}</Link>
            </Button>
          </div>
          <div>
            <h2 className="text-xl font-semibold text-foreground">
              {t("workWith.title")}
            </h2>
            <p className="mt-2 text-muted-foreground">{t("workWith.body")}</p>
            <div className="mt-6">
              <ContactCta className="h-11 px-6 text-base" />
            </div>
          </div>
        </div>
        <p className="mt-12 text-center">
          <Link
            href="/community"
            className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            {t("communityLink")}
          </Link>
        </p>
      </Container>
    </section>
  );
}