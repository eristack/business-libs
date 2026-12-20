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
        "my-5 max-w-[68ch] border-l-2 border-rule py-1 pl-4 text-muted",
        className,
      )}
    >
      <p className="type-label mb-1">{t(kind)}</p>
      <div className="text-base leading-relaxed">{children}</div>
    </aside>
  );
}

export { Callout };