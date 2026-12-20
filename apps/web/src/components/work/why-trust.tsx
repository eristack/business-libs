import { getTranslations } from "next-intl/server";
import { LedgerStrip } from "@/components/ui/ledger-strip";
import { siteData } from "@/lib/site-data";

const BULLET_KEYS = ["packages", "docs", "opensource"] as const;

export async function WhyTrust() {
  const t = await getTranslations("work.trust");
  const { packages, docPages, skills } = siteData.stats;

  return (
    <div className="flex flex-col gap-10">
      <LedgerStrip
        items={[
          { value: String(packages), label: t("strip.packages") },
          { value: String(docPages), label: t("strip.docPages") },
          { value: String(skills), label: t("strip.skills") },
        ]}
      />
      <ul className="divide-y divide-border">
        {BULLET_KEYS.map((key) => (
          <li
            key={key}
            className="py-4 text-base leading-relaxed text-muted"
          >
            {key === "packages" ? t(key, { packages }) : t(key)}
          </li>
        ))}
      </ul>
    </div>
  );
}