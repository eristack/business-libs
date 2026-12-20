import { getTranslations } from "next-intl/server";
import { Container } from "@/components/ui/container";
import { siteData } from "@/lib/site-data";

const SKILL_LOAD_CMD =
  "pnpm dlx @tanstack/intent@latest load @eristack/primitives#money-amounts";

export async function HomeAgents() {
  const t = await getTranslations("home.agents");
  const skills = siteData.stats.skills;

  return (
    <section className="border-b border-border bg-surface-raised/50 py-12 sm:py-16">
      <Container className="max-w-3xl">
        <h2 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          {t("title")}
        </h2>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
          {t("body")}
        </p>
        <p className="mt-6 font-mono text-sm text-primary">
          {t("skillsCount", { skills })}
        </p>
        <pre className="mt-4 overflow-x-auto rounded-xl border border-border bg-card p-4 font-mono text-xs leading-relaxed text-muted-foreground sm:text-sm">
          <code>{SKILL_LOAD_CMD}</code>
        </pre>
      </Container>
    </section>
  );
}