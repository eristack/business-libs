"use client";

import type { FileOrigin, InsertedLines } from "@eristack/cli";
import { Check, Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { diffLines, fileLines, type DiffHunk } from "@/lib/cli/diff";
import { layerColor } from "@/lib/cli/layers";
import { cn } from "@/lib/cn";
import { copyTextToClipboard } from "@/lib/copy-text";
import { LayerTag } from "../layer-tag";
import { requestHighlight, subscribeHighlight, tokensOf, type Token } from "./highlight";

const LINE = "h-5 leading-5";

function tint(layer: string) {
  return `color-mix(in srgb, ${layerColor(layer)} 8%, transparent)`;
}

function insertAt(origin: FileOrigin | undefined, line: number): InsertedLines | undefined {
  return origin?.inserted.find((range) => line >= range.from && line <= range.to);
}

function TokenText({ tokens, fallback }: { tokens: Token[] | undefined; fallback: string }) {
  if (!tokens || tokens.length === 0) return fallback || " ";
  return tokens.map((token, index) => (
    <span
      key={index}
      style={{
        color:
          token.light && token.dark ? `light-dark(${token.light}, ${token.dark})` : (token.dark ?? token.light),
        fontStyle: token.italic ? "italic" : undefined,
      }}
    >
      {token.text}
    </span>
  ));
}

function useTokens(path: string, text: string) {
  React.useEffect(() => {
    requestHighlight(path, text);
  }, [path, text]);
  return React.useSyncExternalStore(
    subscribeHighlight,
    () => tokensOf(path, text),
    () => null,
  );
}

function CodeLines({
  path,
  text,
  origin,
  markLine,
}: {
  path: string;
  text: string;
  origin: FileOrigin | undefined;
  markLine: number | null;
}) {
  const t = useTranslations("cliFiles");
  const layers = useTranslations("cli.layers");
  const tokens = useTokens(path, text);
  const lines = fileLines(text);

  return (
    <div className="type-data min-w-max py-2">
      {lines.map((line, index) => {
        const number = index + 1;
        const inserted = insertAt(origin, number);
        const marked = markLine === number;
        const layerName = inserted ? layers(inserted.layer) : "";
        return (
          <div
            key={number}
            id={`cli-files-line-${number}`}
            tabIndex={inserted ? 0 : undefined}
            aria-label={inserted ? t("addedBy", { layer: layerName }) : marked ? t("markedLine", { line: number }) : undefined}
            title={inserted ? t("addedBy", { layer: layerName }) : undefined}
            className={cn("group relative flex", LINE, marked && "bg-[color-mix(in_srgb,var(--brand-primary)_12%,transparent)]")}
            style={inserted && !marked ? { background: tint(inserted.layer) } : undefined}
          >
            {inserted ? (
              <span
                aria-hidden
                className="absolute inset-y-0 left-0 w-[3px]"
                style={{ background: layerColor(inserted.layer) }}
              />
            ) : null}
            {marked ? (
              <span aria-hidden className="absolute inset-y-0 left-0 w-[3px] bg-[var(--brand-primary)]" />
            ) : null}
            <span className="sticky left-0 w-12 shrink-0 select-none bg-surface pr-3 text-right text-muted">
              {number}
            </span>
            <span className="whitespace-pre pr-4 text-foreground">
              <TokenText tokens={tokens?.[index]} fallback={line} />
            </span>
            {inserted ? (
              <span className="pointer-events-none sticky right-2 hidden rounded-[var(--radius-control)] border border-border bg-surface-raised px-1.5 text-[12px] text-muted group-hover:inline group-focus:inline">
                {t("addedBy", { layer: layerName })}
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export function DiffLines({
  path,
  before,
  after,
}: {
  path: string;
  before: string;
  after: string;
}) {
  const beforeTokens = useTokens(path, before);
  const afterTokens = useTokens(path, after);
  const hunks = React.useMemo(() => diffLines(before, after).hunks, [before, after]);

  return (
    <div className="type-data min-w-max py-2">
      {hunks.map((hunk, hunkIndex) => (
        <Hunk
          key={`${hunk.oldStart}-${hunk.newStart}-${hunkIndex}`}
          hunk={hunk}
          beforeTokens={beforeTokens}
          afterTokens={afterTokens}
        />
      ))}
    </div>
  );
}

function Hunk({
  hunk,
  beforeTokens,
  afterTokens,
}: {
  hunk: DiffHunk;
  beforeTokens: Token[][] | null;
  afterTokens: Token[][] | null;
}) {
  return (
    <div>
      {hunk.lines.map((line, index) => {
        const tokens =
          line.kind === "remove"
            ? beforeTokens?.[line.oldLine! - 1]
            : afterTokens?.[(line.newLine ?? 1) - 1];
        return (
          <div
            key={`${line.kind}-${line.oldLine}-${line.newLine}-${index}`}
            className={cn("flex", LINE)}
            style={
              line.kind === "add"
                ? { background: "color-mix(in srgb, var(--cli-added) 12%, transparent)" }
                : line.kind === "remove"
                  ? { background: "color-mix(in srgb, var(--cli-removed) 12%, transparent)" }
                  : undefined
            }
          >
            <span className="sticky left-0 w-10 shrink-0 select-none bg-surface pr-2 text-right text-muted">
              {line.oldLine ?? ""}
            </span>
            <span className="sticky left-10 w-10 shrink-0 select-none bg-surface pr-2 text-right text-muted">
              {line.newLine ?? ""}
            </span>
            <span
              className={cn(
                "w-4 shrink-0 select-none text-center",
                line.kind === "add" && "text-[var(--cli-added)]",
                line.kind === "remove" && "text-[var(--cli-removed)]",
              )}
            >
              {line.kind === "add" ? "+" : line.kind === "remove" ? "−" : " "}
            </span>
            <span className="whitespace-pre pr-4 text-foreground">
              <TokenText tokens={tokens} fallback={line.text} />
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function CodePane({
  path,
  text,
  origin,
  markLine,
  removed,
  beforeText,
  showDiff,
  canDiff,
  onShowDiff,
}: {
  path: string;
  text: string;
  origin: FileOrigin | undefined;
  markLine: number | null;
  removed: boolean;
  beforeText: string | null;
  showDiff: boolean;
  canDiff: boolean;
  onShowDiff: (next: boolean) => void;
}) {
  const t = useTranslations("cliFiles");
  const [copied, setCopied] = React.useState(false);
  const lines = fileLines(text).length;

  React.useEffect(() => {
    if (markLine == null) return;
    document.getElementById(`cli-files-line-${markLine}`)?.scrollIntoView({ block: "center" });
  }, [path, markLine, showDiff]);

  const copy = async () => {
    if (!(await copyTextToClipboard(text))) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex max-h-[70vh] min-h-[50vh] min-w-0 flex-1 flex-col lg:max-h-none lg:min-h-0">
      <div className="flex shrink-0 flex-col gap-1.5 border-b border-border px-3 py-2">
        <p className="type-data break-all text-[13px] text-foreground">{path}</p>
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        {origin ? <LayerTag layer={origin.layer} className="text-[12px] text-muted" /> : null}
        {origin?.changedBy.map((layer) => (
          <LayerTag key={layer} layer={layer} className="text-[12px] text-muted" />
        ))}
        <span className="text-[12px] text-muted">{t("lines", { count: lines })}</span>
        {canDiff ? (
          <div role="radiogroup" aria-label={t("view")} className="flex rounded-[var(--radius-control)] border border-border p-0.5">
            <button
              type="button"
              role="radio"
              aria-checked={!showDiff}
              onClick={() => onShowDiff(false)}
              className={cn(
                "h-7 rounded-lg px-2 text-[12px]",
                !showDiff ? "bg-surface-raised text-foreground" : "text-muted hover:text-foreground",
              )}
            >
              {t("code")}
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={showDiff}
              onClick={() => onShowDiff(true)}
              className={cn(
                "h-7 rounded-lg px-2 text-[12px]",
                showDiff ? "bg-surface-raised text-foreground" : "text-muted hover:text-foreground",
              )}
            >
              {t("whatChanged")}
            </button>
          </div>
        ) : null}
        <button
          type="button"
          onClick={copy}
          className="inline-flex h-7 items-center gap-1 rounded-[var(--radius-control)] px-2 text-[12px] text-muted hover:text-foreground"
        >
          {copied ? <Check aria-hidden className="size-3.5" /> : <Copy aria-hidden className="size-3.5" />}
          {copied ? t("copied") : t("copy")}
        </button>
        </div>
      </div>
      {removed ? <p className="shrink-0 border-b border-border px-3 py-2 text-[13px] text-muted">{t("removedNote")}</p> : null}
      <div className="min-h-0 min-w-0 flex-1 overflow-auto bg-surface">
        {showDiff && beforeText != null ? (
          <DiffLines path={path} before={beforeText} after={text} />
        ) : (
          <CodeLines path={path} text={text} origin={origin} markLine={markLine} />
        )}
      </div>
    </div>
  );
}
