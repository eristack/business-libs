import { getTranslations } from "next-intl/server";
import { LedgerStrip } from "@/components/ui/ledger-strip";
import { libraryPackages, siteData } from "@/lib/site-data";

const BULLET_KEYS = ["packages", "docs", "opensource"] as const;

export async function WhyTrust() {
  const t = await getTranslations("work.trust");
  const { docPages, skills } = siteData.stats;
  const packages = libraryPackages().length;

  return (
    <div className="flex flex-col gap-8">
      <LedgerStrip
        items={[
          { value: String(packages), label: t("strip.packages") },
          { value: String(docPages), label: t("strip.docPages") },
          { value: String(skills), label: t("strip.skills") },
        ]}
      />
      <ul className="grid gap-3">
        {BULLET_KEYS.map((key) => (
          <li
            key={key}
            className="rounded-[var(--radius-card)] border border-border bg-surface-raised px-4 py-3 text-[15px] leading-relaxed text-muted"
          >
            {key === "packages" ? t(key, { packages }) : t(key)}
          </li>
        ))}
      </ul>
    </div>
  );
}