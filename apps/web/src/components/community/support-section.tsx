import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import {
  Table,
  TCell,
  THead,
  THeaderCell,
  TRow,
} from "@/components/ui/data-table";
import {
  supportTierCta,
  supportTierIds,
} from "@/lib/community-content";

const FEATURE_KEYS = ["one", "two", "three", "four"] as const;

export async function CommunitySupportSection() {
  const t = await getTranslations("community.support");

  return (
    <Table>
      <THead>
        <tr>
          <THeaderCell>{t("columns.tier")}</THeaderCell>
          <THeaderCell>{t("columns.includes")}</THeaderCell>
          <THeaderCell className="text-right">{t("columns.action")}</THeaderCell>
        </tr>
      </THead>
      <tbody>
        {supportTierIds.map((id) => {
          const { href, external } = supportTierCta(id);
          const featureKeys = FEATURE_KEYS.slice(0, id === "community" ? 3 : 4);

          return (
            <TRow key={id}>
              <TCell>
                <p className="font-mono text-foreground">{t(`tiers.${id}.name`)}</p>
                <p className="type-data mt-1 text-muted">{t(`tiers.${id}.price`)}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {t(`tiers.${id}.description`)}
                </p>
              </TCell>
              <TCell>
                <ul className="list-inside list-[square] space-y-1 font-mono text-[13px] leading-relaxed text-muted marker:text-foreground">
                  {featureKeys.map((key) => (
                    <li key={key}>{t(`tiers.${id}.features.${key}`)}</li>
                  ))}
                </ul>
              </TCell>
              <TCell className="text-right">
                <Button asChild variant="link" size="sm">
                  <a
                    href={href}
                    {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
                  >
                    {t(`tiers.${id}.cta`)}
                  </a>
                </Button>
              </TCell>
            </TRow>
          );
        })}
      </tbody>
    </Table>
  );
}