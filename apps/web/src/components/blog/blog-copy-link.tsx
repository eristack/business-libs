"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { copyTextToClipboard } from "@/lib/copy-text";
import { cn } from "@/lib/cn";

type BlogCopyLinkButtonProps = {
  url: string;
  className?: string;
};

export function BlogCopyLinkButton({ url, className }: BlogCopyLinkButtonProps) {
  const t = useTranslations("blog");
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      className={cn(
        "inline-flex items-center rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-[color-mix(in_srgb,var(--brand-primary-action)_40%,var(--border))]",
        className,
      )}
      onClick={async () => {
        const ok = await copyTextToClipboard(url);
        if (!ok) return;
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }}
    >
      {copied ? t("copied") : t("copyLink")}
    </button>
  );
}