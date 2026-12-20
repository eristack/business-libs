import { getTranslations } from "next-intl/server";
import { Section } from "@/components/ui/section";
import { Specimen } from "@/components/ui/specimen";

const COMMON_CODE = `const total = 0.1 + 0.2;
// 0.30000000000000004`;

const ERISTACK_CODE = `Money.sum([
  Money.of("0.10", "USD"),
  Money.of("0.20", "USD"),
]) // "0.3 USD"`;

export async function HomeProblem() {
  const t = await getTranslations("home.problem");
  const label = await getTranslations("home.sections");

  return (
    <Section label={label("problem")}>
      <h2 className="type-display-l max-w-[48rem] text-foreground">{t("title")}</h2>
      <p className="mt-5 max-w-[68ch] text-lg leading-[1.55] text-muted">{t("body")}</p>
      <div className="mt-10 grid min-w-0 gap-0 md:grid-cols-2 md:divide-x md:divide-border">
        <div className="min-w-0 pb-8 md:pb-0 md:pr-8">
          <Specimen code={COMMON_CODE} lang="ts" caption={t("commonLabel")} />
        </div>
        <div className="min-w-0 pt-8 md:pt-0 md:pl-8">
          <Specimen code={ERISTACK_CODE} lang="ts" caption={t("eristackLabel")} />
        </div>
      </div>
    </Section>
  );
}