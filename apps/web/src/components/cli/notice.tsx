"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Picks } from "@/lib/cli/picks";
import { useCli } from "./cli-context";

/** Says which other answers changed, and offers the way back. */
export function Notice() {
  const { notice, undo, dismiss } = useCli();
  const t = useTranslations("cli");
  const changed = (key: keyof Picks, picks: Picks) => {
    const value = picks[key];
    if (Array.isArray(value)) return t("notice.noModules");
    return t(`notice.${key}.${value}`);
  };
  return (
    <div role="status" className="shrink-0">
      {notice ? (
        <div className="flex items-start gap-3 border-b border-border bg-surface-raised px-4 py-2.5 text-[13px]">
          <p className="min-w-0 flex-1 text-muted">
            <span className="text-foreground">
              {t("notice.switched", {
                changes: notice.alsoChanged.map((key) => changed(key, notice.picks)).join(", "),
              })}
            </span>{" "}
            <span lang="en">{notice.reason}</span>
          </p>
          <button
            type="button"
            onClick={undo}
            className="shrink-0 font-medium text-[var(--accent-text)] hover:underline"
          >
            {t("notice.undo")}
          </button>
          <button
            type="button"
            onClick={dismiss}
            aria-label={t("notice.close")}
            className="shrink-0 rounded text-muted hover:text-foreground"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
