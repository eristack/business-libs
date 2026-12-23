"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import { presetPicks, PRESETS, toQuery, type PresetId } from "@/lib/cli/picks";
import { useCli } from "./cli-context";

export function Presets() {
  const { picks, setPicks } = useCli();
  const t = useTranslations("cli");
  const now = toQuery(picks);
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t("presets.title")}>
      <span className="mr-1 text-sm text-muted">{t("presets.title")}</span>
      {(Object.keys(PRESETS) as PresetId[]).map((id) => {
        const next = presetPicks(id, picks.name);
        const on = toQuery(next) === now;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={on}
            onClick={() => setPicks(next)}
            className={cn(
              "h-8 rounded-full border px-3.5 text-[13px] transition-colors duration-150",
              on
                ? "border-[var(--brand-primary)] bg-surface-raised text-foreground"
                : "border-border text-muted hover:border-foreground/20 hover:text-foreground",
            )}
          >
            {t(`presets.${id}`)}
          </button>
        );
      })}
    </div>
  );
}
