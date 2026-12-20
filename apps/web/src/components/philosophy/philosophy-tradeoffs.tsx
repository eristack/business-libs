import { getTranslations } from "next-intl/server";
import { Section } from "@/components/ui/section";
import {
  Table,
  TCell,
  THead,
  THeaderCell,
  TRow,
} from "@/components/ui/data-table";

const TRADEOFF_KEYS = ["opinionated", "early", "product"] as const;

export async function PhilosophyTradeoffs() {
  const t = await getTranslations("philosophy");
  const label = await getTranslations("philosophy.sections");

  return (
    <Section label={label("tradeoffs")} strong={false}>
      <Table>
        <THead>
          <TRow>
            <THeaderCell>{t("tradeoffsColTitle")}</THeaderCell>
            <THeaderCell>{t("tradeoffsColBody")}</THeaderCell>
          </TRow>
        </THead>
        <tbody>
          {TRADEOFF_KEYS.map((key) => (
            <TRow key={key}>
              <TCell className="type-display-m max-w-[20rem] text-foreground">
                {t(`tradeoffs.${key}.title`)}
              </TCell>
              <TCell className="max-w-[56ch] text-muted">
                {t(`tradeoffs.${key}.body`)}
              </TCell>
            </TRow>
          ))}
        </tbody>
      </Table>
    </Section>
  );
}