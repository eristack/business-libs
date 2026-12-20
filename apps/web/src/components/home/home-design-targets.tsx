import { getTranslations } from "next-intl/server";
import { Section } from "@/components/ui/section";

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
      <dl className="divide-y divide-border">
        {TARGET_KEYS.map((key, index) => (
          <div
            key={key}
            className="grid grid-cols-1 gap-4 py-6 sm:grid-cols-12 sm:gap-6 sm:py-8"
          >
            <dt className="sm:col-span-2">
              <span className="font-serif text-[3rem] leading-none text-muted tabular-nums">
                {index + 1}
              </span>
            </dt>
            <dd className="sm:col-span-4">
              <span className="type-display-m text-foreground">{t(`${key}.title`)}</span>
            </dd>
            <dd className="text-base leading-relaxed text-muted sm:col-span-6">
              {t(`${key}.description`)}
            </dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}