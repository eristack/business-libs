import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/ui/section";
import { Specimen } from "@/components/ui/specimen";
import { Link } from "@/i18n/navigation";
import {
  HOME_WIDGETS_DEFINE_CODE,
  HOME_WIDGETS_DRIZZLE_CODE,
  HOME_WIDGETS_PRISMA_CODE,
} from "@/lib/marketing/home-widgets-schema";

const CHECK_CODE = `pnpm exec eristack-schema generate
pnpm exec eristack-schema check
pnpm exec eristack-schema parity --sqlite`;

export async function HomeSchemaOnce() {
  const t = await getTranslations("home.schemaOnce");
  const label = await getTranslations("home.sections");

  return (
    <Section label={label("schemaOnce")} id="schema-once">
      <h2 className="type-display-l max-w-[48rem] text-foreground">{t("title")}</h2>
      <p className="mt-5 max-w-[68ch] text-lg leading-[1.55] text-muted">{t("body")}</p>

      <div className="mt-10 min-w-0">
        <Specimen code={HOME_WIDGETS_DEFINE_CODE} lang="ts" caption={t("defineCaption")} />
      </div>

      <div className="mt-6 grid min-w-0 gap-6 md:grid-cols-2">
        <div className="min-w-0">
          <Specimen code={HOME_WIDGETS_DRIZZLE_CODE} lang="ts" caption={t("drizzleCaption")} />
        </div>
        <div className="min-w-0">
          <Specimen code={HOME_WIDGETS_PRISMA_CODE} lang="prisma" caption={t("prismaCaption")} />
        </div>
      </div>

      <p className="mt-6 max-w-[68ch] text-[15px] leading-relaxed text-muted">
        {t("footnote")}
      </p>

      <div className="mt-6 min-w-0">
        <Specimen code={CHECK_CODE} lang="bash" caption={t("checkCaption")} copy />
      </div>

      <div className="mt-8 flex flex-col flex-wrap gap-3 sm:flex-row sm:items-center">
        <Button asChild variant="outline" size="sm">
          <Link href="/docs/schema/getting-started">{t("schemaDocs")}</Link>
        </Button>
        <Button asChild variant="outline" size="sm">
          <Link href="/docs/prisma/getting-started">{t("prismaDocs")}</Link>
        </Button>
        <Button asChild variant="link" size="sm" className="h-auto px-0">
          <Link href="/blog/define-your-tables-once">{t("blogLink")}</Link>
        </Button>
      </div>
    </Section>
  );
}