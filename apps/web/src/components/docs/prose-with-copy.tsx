"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { copyTextToClipboard } from "@/lib/copy-text";

const COPY_BLOCK_SELECTOR =
  "figure[data-rehype-pretty-code-figure], figure.docs-diagram, figure.specimen.docs-code-block";

type ProseWithCopyProps = {
  html: string;
  className?: string;
};

function mountCopyButton(
  block: HTMLElement,
  pre: HTMLPreElement,
  copyLabel: string,
  copiedLabel: string,
) {
  block.classList.add("docs-code-block");

  if (block.querySelector(".specimen__copy")) return () => {};

  const button = document.createElement("button");
  button.type = "button";
  button.className = "specimen__copy absolute top-3 right-3 z-10";
  button.textContent = copyLabel;

  let resetTimer: number | undefined;

  button.addEventListener("click", async () => {
    const ok = await copyTextToClipboard(pre.textContent ?? "");
    if (!ok) return;
    button.textContent = copiedLabel;
    resetTimer = window.setTimeout(() => {
      button.textContent = copyLabel;
    }, 2000);
  });

  const host = block.querySelector(".relative") ?? block;
  host.classList.add("relative");
  host.appendChild(button);

  return () => {
    if (resetTimer !== undefined) window.clearTimeout(resetTimer);
    button.remove();
  };
}

export function ProseWithCopy({ html, className }: ProseWithCopyProps) {
  const ref = useRef<HTMLDivElement>(null);
  const t = useTranslations("common");

  useEffect(() => {
    const container = ref.current;
    if (!container) return;

    const cleanups: Array<() => void> = [];
    const copyLabel = t("copyCode");
    const copiedLabel = t("copiedCode");

    container.querySelectorAll<HTMLElement>(COPY_BLOCK_SELECTOR).forEach((block) => {
      const pre = block.querySelector("pre");
      if (!pre) return;
      cleanups.push(mountCopyButton(block, pre, copyLabel, copiedLabel));
    });

    return () => {
      for (const cleanup of cleanups) cleanup();
    };
  }, [html, t]);

  return (
    <div
      ref={ref}
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}