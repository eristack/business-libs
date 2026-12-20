import { getTranslations } from "next-intl/server";

const STEP_KEYS = ["discovery", "planning", "development", "handover"] as const;

export async function HowEngagement() {
  const t = await getTranslations("work.engagement");

  return (
    <ol className="grid grid-cols-1 border-y border-border lg:grid-cols-4 lg:divide-x lg:divide-border">
      {STEP_KEYS.map((key, index) => (
        <li
          key={key}
          className="border-b border-border px-0 py-8 last:border-b-0 lg:border-b-0 lg:px-6 lg:py-6 lg:first:pl-0 lg:last:pr-0"
        >
          <p
            className="font-serif text-[3rem] leading-none text-muted"
            aria-hidden
          >
            {index + 1}
          </p>
          <p className="type-display-m mt-4 text-[1.75rem] text-foreground">
            {t(`${key}.title`)}
          </p>
          <p className="mt-3 text-base leading-relaxed text-muted">
            {t(`${key}.body`)}
          </p>
        </li>
      ))}
    </ol>
  );
}