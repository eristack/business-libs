import * as React from "react";
import { getTranslations } from "next-intl/server";
import { cn } from "@/lib/cn";

type CalloutKind = "note" | "warning" | "tip";

type CalloutProps = {
  kind: CalloutKind;
  children: React.ReactNode;
  className?: string;
};

async function Callout({ kind, children, className }: CalloutProps) {
  const t = await getTranslations("callout");

  return (
    <aside
      data-slot="callout"
      className={cn(
        "my-5 max-w-[68ch] rounded-[var(--radius-card)] border border-border bg-surface px-4 py-3 text-muted",
        className,
      )}
    >
      <p className="mb-1 text-sm font-semibold text-foreground">{t(kind)}</p>
      <div className="text-base leading-relaxed">{children}</div>
    </aside>
  );
}

export { Callout };