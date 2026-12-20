import { getTranslations } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const STEP_KEYS = ["discovery", "planning", "development", "handover"] as const;

export async function HowEngagement() {
  const t = await getTranslations("work.engagement");

  return (
    <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {STEP_KEYS.map((key, index) => (
        <li key={key}>
          <Card className="h-full">
            <CardHeader className="gap-2 p-5 pb-0">
              <span className="type-data text-muted" aria-hidden>
                {String(index + 1).padStart(2, "0")}
              </span>
              <CardTitle className="text-base">{t(`${key}.title`)}</CardTitle>
            </CardHeader>
            <CardContent className="p-5 pt-2 text-[15px] leading-relaxed text-muted">
              {t(`${key}.body`)}
            </CardContent>
          </Card>
        </li>
      ))}
    </ol>
  );
}