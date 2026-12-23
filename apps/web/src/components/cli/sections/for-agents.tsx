"use client";

import {
  fileList,
  renderQuestionsJson,
  runDoctor,
  stableStringify,
} from "@eristack/cli";
import { Check, Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { Link } from "@/i18n/navigation";
import { copyTextToClipboard } from "@/lib/copy-text";
import { useCli } from "../cli-context";
import { SectionShell, SectionWait } from "./shell";

const LINES = 16;

function shorten(text: string): { cut: boolean; text: string } {
  const lines = text.trimEnd().split("\n");
  if (lines.length <= LINES) return { cut: false, text: lines.join("\n") };
  return { cut: true, text: lines.slice(0, LINES).join("\n") };
}

function CopyButton({ text, label, copiedLabel }: { text: string; label: string; copiedLabel: string }) {
  const [copied, setCopied] = React.useState(false);
  const copy = async () => {
    if (!(await copyTextToClipboard(text))) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-control)] border border-border px-2.5 text-[13px] text-foreground hover:bg-surface-raised"
    >
      {copied ? <Check aria-hidden className="size-3.5" /> : <Copy aria-hidden className="size-3.5" />}
      {copied ? copiedLabel : label}
    </button>
  );
}

function CommandBlock({
  command,
  output,
  shortened,
}: {
  command: string;
  output: string;
  shortened: string;
}) {
  const shown = shorten(output);
  return (
    <div className="min-w-0">
      <p className="type-data text-[13px] text-foreground">{command}</p>
      <pre className="type-data mt-2 max-h-[16rem] overflow-auto rounded-[var(--radius-control)] border border-border bg-surface-raised p-3 text-[12px] leading-5 text-muted">
        {shown.text}
      </pre>
      {shown.cut ? <p className="mt-1 text-xs text-muted">{shortened}</p> : null}
    </div>
  );
}

export function ForAgents() {
  const t = useTranslations("cliMore.agents");
  const { app, rules, source } = useCli();

  const questions = React.useMemo(
    () => renderQuestionsJson(rules.decisions, rules.standards),
    [rules],
  );

  const plan = React.useMemo(() => {
    if (!app) return null;
    return stableStringify({
      files: fileList(app.files),
      kind: app.result.blueprint.kind,
      layers: app.result.layers,
      omitted: app.result.omitted,
      packages: app.result.packages,
      standards: app.result.standards.map((entry) => ({
        id: entry.id,
        packages: entry.packages,
        rule: entry.rule,
        title: entry.title,
      })),
      warnings: app.result.warnings,
    });
  }, [app]);

  const doctor = React.useMemo(() => {
    if (!app || !source) return null;
    return stableStringify(
      runDoctor({
        catalog: source.catalog,
        files: app.files,
        standards: rules.standards,
      }),
    );
  }, [app, source, rules.standards]);

  return (
    <SectionShell title={t("title")} lede={t("lede")}>
      <div className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
          <pre className="type-data min-w-0 flex-1 overflow-x-auto whitespace-pre-wrap rounded-[var(--radius-control)] border border-border bg-surface-raised p-3 text-[13px] leading-5 text-foreground">
            {t("prompt")}
          </pre>
          <CopyButton text={t("prompt")} label={t("copy")} copiedLabel={t("copied")} />
        </div>
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <Link href="/agents" className="text-[var(--accent-text)] hover:underline">
            {t("agentsLink")}
          </Link>
          <Link href="/docs/cli/getting-started" className="text-[var(--accent-text)] hover:underline">
            {t("docsLink")}
          </Link>
        </p>
        {!app || !source || !plan || !doctor ? (
          <SectionWait />
        ) : (

          <div className="grid min-h-[18rem] gap-4 lg:grid-cols-3">
            <CommandBlock
              command="pnpm dlx @eristack/cli questions --kind erp --json"
              output={questions}
              shortened={t("shortened")}
            />
            <CommandBlock
              command="pnpm dlx @eristack/cli plan --answers answers.json --json"
              output={plan}
              shortened={t("shortened")}
            />
            <CommandBlock
              command="pnpm dlx @eristack/cli doctor --json"
              output={doctor}
              shortened={t("shortened")}
            />
          </div>
        )}
      </div>
    </SectionShell>
  );
}
