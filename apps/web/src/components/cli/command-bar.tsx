"use client";

import { Check, Copy, Download } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { answersOf, initCommand } from "@/lib/cli/picks";
import { cn } from "@/lib/cn";
import { copyTextToClipboard } from "@/lib/copy-text";
import { useCli } from "./cli-context";

/** One paste: write answers.json, then run the CLI with it. */
export function pasteScript(answers: string, command: string): string {
  return `cat > answers.json <<'JSON'\n${answers.trimEnd()}\nJSON\n${command}\n`;
}

export function CommandBar({ className }: { className?: string }) {
  const { picks, app } = useCli();
  const t = useTranslations("cli");
  const [copied, setCopied] = React.useState(false);
  const command = initCommand(picks);
  const answers = `${JSON.stringify(answersOf(picks), null, 2)}\n`;

  const copy = async () => {
    if (!(await copyTextToClipboard(pasteScript(answers, command)))) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-t border-border bg-surface-raised px-4 py-3 md:flex-row md:items-center",
        className,
      )}
    >
      <code className="type-data min-w-0 flex-1 overflow-x-auto whitespace-nowrap text-foreground [scrollbar-width:none]">
        <span aria-hidden className="mr-2 text-muted">
          $
        </span>
        {command}
      </code>
      {app ? (
        <p className="hidden shrink-0 text-xs text-muted xl:block">
          {t("command.summary", {
            files: Object.keys(app.files).length,
            packages: app.packages.length,
            routes: app.routes.length,
            tables: app.tables.length,
          })}
        </p>
      ) : null}
      <div className="flex shrink-0 gap-2">
        <Button asChild variant="outline" size="sm">
          <a href={`data:application/json;charset=utf-8,${encodeURIComponent(answers)}`} download="answers.json">
            <Download aria-hidden className="size-4" />
            answers.json
          </a>
        </Button>
        <Button size="sm" onClick={copy} title={t("command.copyHint")}>
          {copied ? <Check aria-hidden className="size-4" /> : <Copy aria-hidden className="size-4" />}
          {copied ? t("command.copied") : t("command.copy")}
        </Button>
      </div>
    </div>
  );
}
