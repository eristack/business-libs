import { getTranslations } from "next-intl/server";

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
    <ul className="divide-y divide-border">
      {ITEM_KEYS.map((key) => (
        <li
          key={key}
          className="grid grid-cols-1 gap-2 py-5 sm:grid-cols-12 sm:gap-6"
        >
          <p className="type-display-m text-[1.75rem] sm:col-span-4">
            {t(`${key}.title`)}
          </p>
          <p className="text-base leading-relaxed text-muted sm:col-span-8">
            {t(`${key}.body`)}
          </p>
        </li>
      ))}
    </ul>
  );
}