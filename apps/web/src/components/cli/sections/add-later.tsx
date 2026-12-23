"use client";

import { buildLayer } from "@eristack/cli";
import { Check, Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { LayerDot } from "@/components/cli/layer-tag";
import { cn } from "@/lib/cn";
import { copyTextToClipboard } from "@/lib/copy-text";
import { useCli } from "../cli-context";
import { DiffLines } from "../files/code-pane";
import {
  addCommand,
  capabilityToShow,
  CAPABILITY_LAYER,
  fileAddWouldChange,
  missingCapabilities,
  planAddOnApp,
  shippedPaths,
  withVisitorLine,
  type AddCapability,
} from "./plan-add";
import { SectionShell, SectionWait } from "./shell";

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

export function AddLater() {
  const t = useTranslations("cliMore.add");
  const { app, source, rules } = useCli();
  const [capability, setCapability] = React.useState<AddCapability | null>(null);
  const [pickedFile, setPickedFile] = React.useState<string | null>(null);
  const [edited, setEdited] = React.useState(false);

  const missing = app ? missingCapabilities(app) : [];
  const chosen = React.useMemo(() => (app ? capabilityToShow(app, capability) : null), [app, capability]);

  const basePlan = React.useMemo(() => {
    if (!app || !source || !chosen) return null;
    return planAddOnApp(app, source, rules, chosen);
  }, [app, source, rules, chosen]);

  const shipped = React.useMemo(() => {
    if (!basePlan?.ok || !source) return new Set<string>();
    return shippedPaths(
      basePlan.planned.addedLayers
        .filter((id) => source.layers[id])
        .map((id) => buildLayer(source.layers[id]!, basePlan.planned.answers, source.catalog)),
    );
  }, [basePlan, source]);

  const editFile =
    app && basePlan?.ok ? fileAddWouldChange(app.files, basePlan.planned, shipped) : null;

  const editedFiles = React.useMemo(() => {
    if (!app || !edited || !editFile) return null;
    return {
      ...app.files,
      [editFile]: withVisitorLine(app.files[editFile]!, t("visitorLine"), editFile),
    };
  }, [app, edited, editFile, t]);

  const plan = React.useMemo(() => {
    if (!app || !source || !chosen || !basePlan) return null;
    if (!editedFiles) return basePlan;
    return planAddOnApp(app, source, rules, chosen, editedFiles);
  }, [app, source, rules, chosen, basePlan, editedFiles]);

  const currentFiles = editedFiles ?? app?.files;
  const written = plan?.ok ? plan.planned.files : [];
  const selected = pickedFile && written.includes(pickedFile) ? pickedFile : (written.find((file) => file === "apps/api/src/app.ts") ?? written[0] ?? null);

  return (
    <SectionShell title={t("title")} lede={t("lede")}>
      {!app || !source ? (
        <SectionWait tall />
      ) : (
        <div className="space-y-4">
          {missing.length === 0 ? (
            <p className="text-sm text-muted">{t("none")}</p>
          ) : (
            <div className="flex flex-wrap gap-2" role="group" aria-label={t("title")}>
              {missing.map((id) => {
                const on = id === chosen;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      setCapability(id);
                      setPickedFile(null);
                      setEdited(false);
                    }}
                    className={cn(
                      "inline-flex h-8 items-center gap-2 rounded-[var(--radius-control)] border px-2.5 text-[13px]",
                      on
                        ? "border-[var(--border-strong)] bg-surface-raised text-foreground"
                        : "border-border text-muted hover:text-foreground",
                    )}
                  >
                    <LayerDot layer={CAPABILITY_LAYER[id]} />
                    {t(`capabilities.${id}`)}
                  </button>
                );
              })}
            </div>
          )}

          {basePlan && !basePlan.ok ? (
            <p className="type-data rounded-[var(--radius-control)] border border-border bg-surface-raised p-3 text-[13px] text-foreground">
              {basePlan.code}: {basePlan.reason}
            </p>
          ) : null}

          {basePlan?.ok && editFile ? (
            <div>
              <button
                type="button"
                role="switch"
                aria-checked={edited}
                onClick={() => {
                  setEdited(!edited);
                  setPickedFile(editFile);
                }}
                className="flex h-8 items-center gap-2 text-[13px] text-foreground"
              >
                <span
                  aria-hidden
                  className={cn(
                    "flex h-4 w-7 items-center rounded-full border border-border px-0.5",
                    edited ? "justify-end bg-[var(--brand-primary)]" : "bg-surface-raised",
                  )}
                >
                  <span className={cn("size-2.5 rounded-full", edited ? "bg-white" : "bg-[var(--border-strong)]")} />
                </span>
                {t("edited", { file: editFile })}
              </button>
              {edited ? <p className="mt-1 text-xs text-muted">{t(plan?.ok ? "editedKept" : "editedHint")}</p> : null}
            </div>
          ) : null}

          {edited && plan && !plan.ok ? (
            <p className="type-data rounded-[var(--radius-control)] border border-border bg-surface-raised p-3 text-[13px] text-foreground">
              {plan.code}: {plan.reason}
            </p>
          ) : null}

          {plan?.ok && currentFiles ? (
            <AddResult
              command={addCommand(plan.capability)}
              current={currentFiles}
              plan={plan.planned}
              selected={selected}
              onSelect={setPickedFile}
            />
          ) : null}
        </div>
      )}
    </SectionShell>
  );
}

function AddResult({
  command,
  current,
  plan,
  selected,
  onSelect,
}: {
  command: string;
  current: Record<string, string>;
  plan: { files: string[]; writes: Record<string, string> };
  selected: string | null;
  onSelect: (file: string) => void;
}) {
  const t = useTranslations("cliMore.add");
  const created = plan.files.filter((file) => current[file] === undefined);
  const changed = plan.files.filter((file) => current[file] !== undefined);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <code className="type-data min-w-0 flex-1 overflow-x-auto whitespace-nowrap text-foreground">
          {command}
        </code>
        <CopyButton text={command} label={t("copy")} copiedLabel={t("copied")} />
      </div>
      <p className="text-[13px] text-muted">
        {t("newFiles", { count: created.length })}
        {" · "}
        {t("changedFiles", { count: changed.length })}
      </p>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
        <ul className="max-h-[26rem] overflow-auto rounded-[var(--radius-control)] border border-border">
          {plan.files.map((file) => {
            const isNew = current[file] === undefined;
            const on = file === selected;
            return (
              <li key={file}>
                <button
                  type="button"
                  onClick={() => onSelect(file)}
                  className={cn(
                    "flex w-full items-baseline justify-between gap-2 px-3 py-1.5 text-left text-[13px]",
                    on ? "bg-surface-raised text-foreground" : "text-muted hover:text-foreground",
                  )}
                >
                  <span className="type-data min-w-0 truncate">{file}</span>
                  <span className="shrink-0 text-xs">{isNew ? t("new") : t("changed")}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <div className="min-w-0">
          <p className="mb-2 text-xs text-muted">{t("diff")}</p>
          <div
            tabIndex={0}
            className="max-h-[24.5rem] overflow-auto rounded-[var(--radius-control)] border border-border bg-surface [scrollbar-width:thin]"
          >
            {selected ? (
              <DiffLines path={selected} before={current[selected] ?? ""} after={plan.writes[selected] ?? ""} />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
