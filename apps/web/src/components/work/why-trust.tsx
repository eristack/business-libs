import { getTranslations } from "next-intl/server";
import { siteData } from "@/lib/site-data";

const BULLET_KEYS = ["packages", "docs", "opensource"] as const;

export async function WhyTrust() {
  const t = await getTranslations("work.trust");
  const { packages } = siteData.stats;

  return (
    <ul className="flex flex-col gap-3 text-[15px] leading-relaxed text-muted-foreground">
      {BULLET_KEYS.map((key) => (
        <li key={key} className="flex gap-3">
          <span
            className="mt-2 size-1.5 shrink-0 rounded-full bg-primary"
            aria-hidden
          />
          <span>
            {key === "packages"
              ? t(key, { packages })
              : t(key)}
          </span>
        </li>
      ))}
    </ul>
  );
}