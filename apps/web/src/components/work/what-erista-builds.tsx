import { getTranslations } from "next-intl/server";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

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
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {ITEM_KEYS.map((key) => (
        <Card key={key} className="border-dashed">
          <CardHeader className="pb-4">
            <CardTitle className="text-base">{t(`${key}.title`)}</CardTitle>
            <CardDescription className="text-sm leading-relaxed">
              {t(`${key}.body`)}
            </CardDescription>
          </CardHeader>
        </Card>
      ))}
    </div>
  );
}