import { getTranslations } from "next-intl/server";
import { Section } from "@/components/ui/section";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const TRADEOFF_KEYS = ["opinionated", "early", "product"] as const;

export async function PhilosophyTradeoffs() {
  const t = await getTranslations("philosophy");
  const label = await getTranslations("philosophy.sections");

  return (
    <Section label={label("tradeoffs")}>
      <ul className="grid gap-4">
        {TRADEOFF_KEYS.map((key) => (
          <li key={key}>
            <Card>
              <CardHeader className="p-5 pb-2">
                <CardTitle className="text-base">{t(`tradeoffs.${key}.title`)}</CardTitle>
              </CardHeader>
              <CardContent className="p-5 pt-0 text-[15px] leading-relaxed text-muted">
                {t(`tradeoffs.${key}.body`)}
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </Section>
  );
}