import { getTranslations } from "next-intl/server";
import { Section } from "@/components/ui/section";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const TENET_KEYS = ["one", "two", "three", "four"] as const;

export async function PhilosophyTenets() {
  const t = await getTranslations("philosophy");
  const label = await getTranslations("philosophy.sections");

  return (
    <Section label={label("beliefs")}>
      <ul className="grid gap-4 sm:grid-cols-2">
        {TENET_KEYS.map((key) => (
          <li key={key}>
            <Card className="h-full">
              <CardHeader className="p-5 pb-2">
                <CardTitle className="text-base">{t(`tenets.${key}.title`)}</CardTitle>
              </CardHeader>
              <CardContent className="p-5 pt-0 text-[15px] leading-relaxed text-muted">
                {t(`tenets.${key}.body`)}
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </Section>
  );
}