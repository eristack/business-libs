"use client";

import { useCallback, useState } from "react";
import { copyTextToClipboard } from "@/lib/copy-text";

type CodeBlockCopyProps = {
  code: string;
};

export function CodeBlockCopy({ code }: CodeBlockCopyProps) {
  const [copied, setCopied] = useState(false);

  const onCopy = useCallback(async () => {
    const ok = await copyTextToClipboard(code);
    if (!ok) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }, [code]);

  return (
    <div className="docs-code-copy-anchor">
      <button
        type="button"
        className="docs-code-copy"
        aria-label={copied ? "Copied" : "Copy code"}
        data-copied={copied ? "true" : undefined}
        onClick={onCopy}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <rect width="14" height="14" x="8" y="8" rx="2" />
          <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
        </svg>
      </button>
    </div>
  );
}