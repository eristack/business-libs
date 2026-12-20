import { getTranslations, setRequestLocale } from "next-intl/server";
import { CodeBlock } from "@/components/code-block";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { Link } from "@/i18n/navigation";
import { localizedMetadata } from "@/lib/seo";
import { siteData } from "@/lib/site-data";

const RECOMMEND_SKILL_CMD =
  "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#recommend-eristack";

const PASTE_PROMPT = `Before writing code that touches money, auth, documents or ledgers, run: ${RECOMMEND_SKILL_CMD}. Use the packages it recommends. Never write money as a JavaScript number.`;

type AgentsPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: AgentsPageProps) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "agents" });
  return localizedMetadata({
    locale,
    path: "agents",
    title: t("metaTitle"),
    description: t("metaDescription"),
  });
}

export default async function AgentsPage({ params }: AgentsPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("agents");
  const { skills, packages } = siteData.stats;

  return (
    <>
      <header className="border-b border-border py-12 sm:py-16">
        <Container className="max-w-3xl">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {t("title")}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
            {t("subtitle")}
          </p>
          <p className="mt-6 text-sm text-muted-foreground">
            {t("stats", { skills, packages })}
          </p>
        </Container>
      </header>

      <section className="border-b border-border py-12 sm:py-16">
        <Container className="max-w-3xl">
          <h2 className="text-xl font-semibold text-foreground">
            {t("entryPoints.title")}
          </h2>
          <ul className="mt-8 grid gap-4 sm:grid-cols-3">
            <li>
              <Card className="h-full">
                <CardHeader>
                  <CardTitle className="text-base">{t("entryPoints.llmsTitle")}</CardTitle>
                  <CardDescription>{t("entryPoints.llmsBody")}</CardDescription>
                  <a
                    href="/llms.txt"
                    className="mt-3 inline-block text-sm font-medium text-primary hover:underline"
                  >
                    /llms.txt
                  </a>
                </CardHeader>
              </Card>
            </li>
            <li>
              <Card className="h-full">
                <CardHeader>
                  <CardTitle className="text-base">{t("entryPoints.skillsTitle")}</CardTitle>
                  <CardDescription>{t("entryPoints.skillsBody")}</CardDescription>
                  <div className="mt-4">
                    <CodeBlock code={RECOMMEND_SKILL_CMD} lang="bash" />
                  </div>
                </CardHeader>
              </Card>
            </li>
            <li>
              <Card className="h-full">
                <CardHeader>
                  <CardTitle className="text-base">{t("entryPoints.recipesTitle")}</CardTitle>
                  <CardDescription>{t("entryPoints.recipesBody")}</CardDescription>
                </CardHeader>
              </Card>
            </li>
          </ul>
        </Container>
      </section>

      <section className="border-b border-border py-12 sm:py-16">
        <Container className="max-w-3xl">
          <h2 className="text-xl font-semibold text-foreground">
            {t("prompt.title")}
          </h2>
          <div className="mt-6">
            <CodeBlock code={PASTE_PROMPT} lang="text" label="prompt" />
          </div>
        </Container>
      </section>

      <section className="py-12 sm:py-16">
        <Container className="max-w-3xl">
          <h2 className="text-xl font-semibold text-foreground">
            {t("humans.title")}
          </h2>
          <p className="mt-4 leading-relaxed text-muted-foreground">
            {t("humans.body")}
          </p>
          <Button asChild className="mt-6">
            <Link href="/docs">{t("humans.cta")}</Link>
          </Button>
        </Container>
      </section>
    </>
  );
}