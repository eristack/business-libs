"use client";

import { useTranslations } from "next-intl";

export function TerminalToolbar({
  addCapability,
  explainId,
  playing,
  disabled,
  onAnswer,
  onPlay,
  onFinish,
  onPlan,
  onDoctor,
  onExplain,
  onAdd,
}: {
  addCapability: string;
  explainId: string;
  playing: boolean;
  disabled: boolean;
  onAnswer: () => void;
  onPlay: () => void;
  onFinish: () => void;
  onPlan: () => void;
  onDoctor: () => void;
  onExplain: () => void;
  onAdd: () => void;
}) {
  const t = useTranslations("cliTerminal");
  const buttons = [
    { id: "answer", label: t("answer"), onClick: onAnswer },
    { id: "play", label: t("play"), onClick: onPlay },
    { id: "plan", label: t("plan"), onClick: onPlan },
    { id: "doctor", label: t("doctor"), onClick: onDoctor },
    { id: "explain", label: t("explain", { id: explainId }), onClick: onExplain },
    { id: "add", label: t("add", { capability: addCapability }), onClick: onAdd },
  ];
  return (
    <div className="flex shrink-0 flex-wrap gap-2">
      {buttons.map((button) => (
        <button
          key={button.id}
          type="button"
          onClick={button.onClick}
          disabled={disabled}
          className="h-8 rounded-full border border-border px-3 text-[13px] text-foreground hover:border-foreground/20 disabled:opacity-50"
        >
          {button.label}
        </button>
      ))}
      {playing ? (
        <button
          type="button"
          onClick={onFinish}
          className="h-8 rounded-full border border-[var(--brand-primary)] px-3 text-[13px] text-foreground"
        >
          {t("finish")}
        </button>
      ) : null}
    </div>
  );
}
