import { getTranslations } from "next-intl/server";
import { DefinitionList } from "@/components/ui/definition-list";

const PRINCIPLE_KEYS = [
  "spine",
  "drizzle",
  "onePackage",
  "docs",
  "adapters",
] as const;

export async function RoadmapPrinciples() {
  const t = await getTranslations("roadmap.principles");

  return (
    <DefinitionList
      numbered
      items={PRINCIPLE_KEYS.map((key) => ({
        term: t(`${key}.title`),
        body: (
          <>
            <p className="type-display-m text-[1.75rem] text-foreground">
              {t(`${key}.title`)}
            </p>
            <p className="mt-2">{t(`${key}.body`)}</p>
          </>
        ),
      }))}
    />
  );
}