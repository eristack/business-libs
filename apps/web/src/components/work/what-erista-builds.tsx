import { getTranslations } from "next-intl/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const ITEM_KEYS = [
  "websites",
  "mobile",
  "ecommerce",
  "custom",
  "takeover",
  "dedicated",
] as const;

export async function WhatEristaBuilds() {
  const t = await getTranslations("work.builds");

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {ITEM_KEYS.map((key) => (
        <li key={key}>
          <Card className="h-full">
            <CardHeader className="p-5 pb-2">
              <CardTitle className="text-base">{t(`${key}.title`)}</CardTitle>
            </CardHeader>
            <CardContent className="p-5 pt-0 text-[15px] leading-relaxed text-muted">
              {t(`${key}.body`)}
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}