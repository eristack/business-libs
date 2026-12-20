import { getTranslations } from "next-intl/server";

const PRINCIPLE_KEYS = [
  "spine",
  "drizzle",
  "onePackage",
  "docs",
  "adapters",
] as const;

export async function RoadmapPrinciples() {
  const t = await getTranslations("roadmap.principles");

  return (
    <ol className="flex flex-col gap-3">
      {PRINCIPLE_KEYS.map((key, index) => (
        <li
          key={key}
          className="rounded-xl border border-border bg-card px-4 py-3 sm:px-5"
        >
          <p className="text-[15px] leading-relaxed text-foreground">
            <span className="mr-2 font-mono text-sm text-primary">
              {index + 1}.
            </span>
            <span className="font-semibold">{t(`${key}.title`)}</span>
            <span className="text-muted-foreground">
              {" "}
              — {t(`${key}.body`)}
            </span>
          </p>
        </li>
      ))}
    </ol>
  );
}