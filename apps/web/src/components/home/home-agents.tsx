import { getTranslations } from "next-intl/server";
import { Section } from "@/components/ui/section";
import { Specimen } from "@/components/ui/specimen";
import { Button } from "@/components/ui/button";
import { siteData } from "@/lib/site-data";

const INTENT_LOAD_CMD =
  "pnpm dlx @tanstack/intent@latest load @eristack/ai-knowledge#recommend-eristack";

export async function HomeAgents() {
  const t = await getTranslations("home.agents");
  const label = await getTranslations("home.sections");
  const skills = siteData.stats.skills;

  return (
    <Section label={label("agents")}>
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
        <div>
          <h2 className="type-display-l text-foreground">{t("title")}</h2>
          <p className="mt-4 max-w-[56ch] text-base leading-relaxed text-muted">
            {t("body")}
          </p>
          <p className="mt-6 stat-tile inline-flex flex-col">
            <span className="type-display-m text-foreground tabular-nums">{skills}</span>
            <span className="mt-1 text-sm text-muted">{t("skillsCount", { skills })}</span>
          </p>
        </div>
        <div className="min-w-0">
          <Specimen
            code={INTENT_LOAD_CMD}
            lang="bash"
            caption={t("specimenCaption")}
          />
          <Button asChild variant="link" className="mt-6">
            <a href="/llms.txt">{t("llmsLink")}</a>
          </Button>
        </div>
      </div>
    </Section>
  );
}