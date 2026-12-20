import { getTranslations } from "next-intl/server";
import { Section } from "@/components/ui/section";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const TARGET_KEYS = [
  "cheap",
  "predictable",
  "reliable",
  "boundaries",
] as const;

export async function HomeDesignTargets() {
  const t = await getTranslations("home.targets");
  const label = await getTranslations("home.sections");

  return (
    <Section label={label("targets")}>
      <ul className="grid gap-4 sm:grid-cols-2">
        {TARGET_KEYS.map((key) => (
          <li key={key}>
            <Card className="h-full">
              <CardHeader className="p-5 pb-2">
                <CardTitle className="text-base">{t(`${key}.title`)}</CardTitle>
              </CardHeader>
              <CardContent className="p-5 pt-0 text-[15px] leading-relaxed text-muted">
                {t(`${key}.description`)}
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </Section>
  );
}