"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

export function SectionShell({
  title,
  lede,
  children,
}: {
  title: string;
  lede: string;
  children: ReactNode;
}) {
  return (
    <section className="container-page py-10 lg:py-14">
      <h2 className="type-display-m text-foreground">{title}</h2>
      <p className="mt-3 max-w-[62ch] text-sm leading-relaxed text-muted">{lede}</p>
      <div className="mt-8">{children}</div>
    </section>
  );
}

export function SectionWait({ tall }: { tall?: boolean }) {
  const t = useTranslations("cliMore");
  return (
    <div
      role="status"
      className={`rounded-[var(--radius-card)] border border-border bg-surface ${tall ? "min-h-[28rem]" : "min-h-[18rem]"}`}
    >
      <p className="p-6 text-sm text-muted">{t("waiting")}</p>
    </div>
  );
}
