import { getTranslations, setRequestLocale } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Section } from "@/components/ui/section";
import { Specimen } from "@/components/ui/specimen";
import { Link } from "@/i18n/navigation";
import { localizedMetadata } from "@/lib/seo";
import { PASTE_PROMPT, RECOMMEND_SKILL_CMD } from "@/lib/agent-prompts";
import { libraryPackages, siteData } from "@/lib/site-data";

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
  const sections = await getTranslations("agents.sections");
  const skills = siteData.stats.skills;
  const packages = libraryPackages().length;

  const entryRows = [
    {
      name: t("entryPoints.llmsTitle"),
      body: t("entryPoints.llmsBody"),
      action: (
        <a href="/llms.txt" className="type-data text-[var(--brand-primary)] hover:underline">
          /llms.txt
        </a>
      ),
    },
    {
      name: t("entryPoints.skillsTitle"),
      body: t("entryPoints.skillsBody"),
      action: (
        <code className="type-data block max-w-full truncate text-muted sm:max-w-none sm:whitespace-normal sm:break-all">
          {RECOMMEND_SKILL_CMD}
        </code>
      ),
    },
    {
      name: t("entryPoints.recipesTitle"),
      body: t("entryPoints.recipesBody"),
      action: (
        <Link
          href="/docs"
          className="type-data text-[var(--brand-primary)] hover:underline"
        >
          {t("entryPoints.recipesAction")}
        </Link>
      ),
    },
  ] as const;

  return (
    <>
      <div className="pt-10">
        <PageHeader
          size="l"
          title={t("title")}
          lede={t("subtitle")}
          meta={t("stats", { skills, packages })}
        />
      </div>

      <Section label={sections("entryPoints")}>
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-4 [&_code]:break-all">
          {entryRows.map((row) => (
            <li
              key={row.name}
              className="rounded-[var(--radius-card)] border border-border bg-surface-raised p-5"
            >
              <p className="font-medium text-foreground">{row.name}</p>
              <p className="mt-2 text-[15px] leading-relaxed text-muted">{row.body}</p>
              <div className="mt-3 min-w-0">{row.action}</div>
            </li>
          ))}
        </ul>
      </Section>

      <Section label={sections("prompt")}>
        <Specimen code={PASTE_PROMPT} lang="text" copy />
      </Section>

      <Section label={sections("humans")}>
        <p className="max-w-[68ch] text-base leading-relaxed text-muted">{t("humans.body")}</p>
        <Button asChild className="mt-6">
          <Link href="/docs">{t("humans.cta")}</Link>
        </Button>
      </Section>
    </>
  );
}