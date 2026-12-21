import { getTranslations } from "next-intl/server";
import { DefinitionList } from "@/components/ui/definition-list";

const PRINCIPLE_KEYS = [
  "spine",
  "drizzle",
  "orm",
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
        body: t(`${key}.body`),
      }))}
    />
  );
}