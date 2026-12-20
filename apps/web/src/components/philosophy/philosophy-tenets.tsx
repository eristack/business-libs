import { getTranslations } from "next-intl/server";
import { Section } from "@/components/ui/section";

const TENET_KEYS = ["one", "two", "three", "four"] as const;

export async function PhilosophyTenets() {
  const t = await getTranslations("philosophy");
  const label = await getTranslations("philosophy.sections");

  return (
    <Section label={label("beliefs")}>
      <ol className="divide-y divide-border">
        {TENET_KEYS.map((key, index) => (
          <li
            key={key}
            className="grid grid-cols-1 gap-4 py-8 sm:grid-cols-12 sm:gap-6 first:pt-0"
          >
            <span
              className="font-serif text-[4rem] leading-none text-muted tabular-nums sm:col-span-2"
              aria-hidden
            >
              {index + 1}
            </span>
            <div className="sm:col-span-10 lg:grid lg:grid-cols-2 lg:gap-8">
              <h2 className="type-display-m text-foreground">{t(`tenets.${key}.title`)}</h2>
              <p className="mt-3 max-w-[56ch] text-base leading-relaxed text-muted lg:mt-0">
                {t(`tenets.${key}.body`)}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}