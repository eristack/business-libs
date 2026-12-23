"use client";

import { useTranslations } from "next-intl";
import { layerColor } from "@/lib/cli/layers";
import { cn } from "@/lib/cn";

export function LayerDot({ layer, className }: { layer: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("size-2 shrink-0 rounded-full", className)}
      style={{ background: layerColor(layer) }}
    />
  );
}

/** The part of the app something belongs to: a coloured dot and its name. */
export function LayerTag({ layer, className }: { layer: string; className?: string }) {
  const t = useTranslations("cli.layers");
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap", className)}>
      <LayerDot layer={layer} />
      {t(layer)}
    </span>
  );
}
