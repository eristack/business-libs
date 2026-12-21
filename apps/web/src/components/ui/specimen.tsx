"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/cn";
import { copyTextToClipboard } from "@/lib/copy-text";

type SpecimenProps = {
  code: string;
  lang?: string;
  caption?: string;
  copy?: boolean;
  className?: string;
};

function Specimen({
  code,
  lang,
  caption,
  copy = false,
  className,
}: SpecimenProps) {
  const t = useTranslations("common");
  const [copied, setCopied] = React.useState(false);

  const onCopy = async () => {
    await copyTextToClipboard(code);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <figure data-slot="specimen" className={cn("specimen", className)}>
      {caption ? (
        <figcaption className="specimen__caption px-5 pt-4">{caption}</figcaption>
      ) : null}
      <div className="relative">
        {copy ? (
          <div className="absolute top-3 right-3 z-10">
            <button type="button" className="specimen__copy" onClick={onCopy}>
              {copied ? t("copiedCode") : t("copyCode")}
            </button>
          </div>
        ) : null}
        <pre
          className={cn("specimen__body", copy && "specimen__body--copy")}
          data-lang={lang}
        >
          <code>{code}</code>
        </pre>
      </div>
    </figure>
  );
}

export { Specimen };