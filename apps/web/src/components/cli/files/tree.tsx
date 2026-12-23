"use client";

import { ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { cn } from "@/lib/cn";
import { LayerDot } from "../layer-tag";
import type { FileMark, FolderNode, TreeRow } from "./model";

const AMBER = "light-dark(#92400e, #fcd34d)";

function Mark({ mark }: { mark: FileMark }) {
  const t = useTranslations("cliFiles");
  const letter = mark === "added" ? "A" : mark === "changed" ? "M" : "D";
  const label = mark === "added" ? t("markAdded") : mark === "changed" ? t("markChanged") : t("markRemoved");
  return (
    <span
      className={cn(
        "type-data w-3 shrink-0 text-center text-[11px]",
        mark === "added" && "text-[var(--cli-added)]",
        mark === "removed" && "text-[var(--cli-removed)]",
      )}
      style={mark === "changed" ? { color: AMBER } : undefined}
      title={label}
    >
      {letter}
    </span>
  );
}

export function FileTree({
  rows,
  openPath,
  focusPath,
  onFocusPath,
  onToggle,
  onOpen,
}: {
  rows: TreeRow[];
  openPath: string;
  focusPath: string;
  onFocusPath: (path: string) => void;
  onToggle: (folder: FolderNode) => void;
  onOpen: (path: string) => void;
}) {
  const t = useTranslations("cliFiles");
  const list = React.useRef<HTMLDivElement>(null);

  const move = (index: number) => {
    const row = rows[index];
    if (!row) return;
    onFocusPath(row.node.path);
    const item = list.current?.querySelector<HTMLElement>(`[data-path="${CSS.escape(row.node.path)}"]`);
    item?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const index = rows.findIndex((row) => row.node.path === focusPath);
    const row = rows[index];
    if (!row) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      move(Math.min(rows.length - 1, index + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      move(Math.max(0, index - 1));
    } else if (event.key === "Home") {
      event.preventDefault();
      move(0);
    } else if (event.key === "End") {
      event.preventDefault();
      move(rows.length - 1);
    } else if (event.key === "ArrowRight" && row.node.kind === "folder") {
      event.preventDefault();
      if (!row.open) onToggle(row.node);
      else move(index + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (row.node.kind === "folder" && row.open) onToggle(row.node);
      else {
        const parent = row.node.path.split("/").slice(0, -1).join("/");
        if (parent) move(rows.findIndex((item) => item.node.path === parent));
      }
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (row.node.kind === "folder") onToggle(row.node);
      else onOpen(row.node.path);
    }
  };

  return (
    <div
      ref={list}
      role="tree"
      aria-label={t("tree")}
      className="min-h-0 flex-1 overflow-auto py-1"
      onKeyDown={onKeyDown}
    >
      {rows.length === 0 ? <p className="px-3 py-2 text-[13px] text-muted">{t("empty")}</p> : null}
      {rows.map((row) => {
        const selected = row.node.kind === "file" && row.node.path === openPath;
        const focused = row.node.path === focusPath;
        return (
          <div
            key={row.node.path}
            role="treeitem"
            data-path={row.node.path}
            aria-level={row.depth + 1}
            aria-expanded={row.node.kind === "folder" ? row.open : undefined}
            aria-selected={row.node.kind === "file" ? selected : undefined}
            tabIndex={focused ? 0 : -1}
            className={cn(
              "flex h-7 cursor-pointer items-center gap-1.5 pr-2 text-[13px] outline-none",
              "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
              selected ? "bg-surface-raised text-foreground" : "text-foreground hover:bg-surface-raised",
            )}
            style={{ paddingLeft: 8 + row.depth * 12 }}
            onClick={() => {
              onFocusPath(row.node.path);
              if (row.node.kind === "folder") onToggle(row.node);
              else onOpen(row.node.path);
            }}
            onFocus={() => onFocusPath(row.node.path)}
          >
            {row.node.kind === "folder" ? (
              <>
                <ChevronRight
                  aria-hidden
                  className={cn("size-3.5 shrink-0 text-muted transition-transform", row.open && "rotate-90")}
                />
                <span className="min-w-0 flex-1 truncate">{row.node.name}</span>
                {!row.open && row.node.changedInside ? (
                  <span
                    aria-label={t("folderChanged")}
                    className="size-1.5 shrink-0 rounded-full bg-[var(--brand-primary)]"
                  />
                ) : null}
              </>
            ) : (
              <>
                <span className="w-3.5 shrink-0" />
                <LayerDot layer={row.node.layer} />
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate",
                    row.node.mark === "removed" && "text-muted line-through",
                  )}
                >
                  {row.node.name}
                </span>
                {row.node.mark ? <Mark mark={row.node.mark} /> : <span className="w-3 shrink-0" />}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
