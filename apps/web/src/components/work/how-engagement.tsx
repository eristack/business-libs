import { getTranslations } from "next-intl/server";

const STEP_KEYS = ["discovery", "planning", "development", "handover"] as const;

export async function HowEngagement() {
  const t = await getTranslations("work.engagement");

  return (
    <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {STEP_KEYS.map((key, index) => (
        <li key={key} className="rounded-xl border border-border bg-card p-4">
          <p className="font-mono text-sm text-primary">{index + 1}</p>
          <p className="mt-2 font-semibold text-foreground">
            {t(`${key}.title`)}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {t(`${key}.body`)}
          </p>
        </li>
      ))}
    </ol>
  );
}