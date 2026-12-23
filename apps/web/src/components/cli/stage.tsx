"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import * as React from "react";
import type { Change } from "@/lib/cli/app";
import { cn } from "@/lib/cn";
import { useCli, type View } from "./cli-context";
import { Notice } from "./notice";
import { Picture } from "./picture/picture";

const loading = () => <Waiting />;
const Screens = dynamic(() => import("./views/screens").then((module) => module.Screens), { loading });
const Files = dynamic(() => import("./views/files").then((module) => module.Files), { loading });
const Database = dynamic(() => import("./views/database").then((module) => module.Database), { loading });
const Api = dynamic(() => import("./views/api").then((module) => module.Api), { loading });
const Terminal = dynamic(() => import("./views/terminal").then((module) => module.Terminal), { loading });

const VIEWS: View[] = ["picture", "screens", "files", "database", "api", "terminal"];

function Waiting() {
  const t = useTranslations("cli");
  const { failed } = useCli();
  return (
    <div className="grid h-full min-h-80 place-items-center p-6 text-sm text-muted" role="status">
      {failed ? t("stage.failed") : t("stage.loading")}
    </div>
  );
}

function TabDelta({ change }: { change: Change | undefined }) {
  if (!change || change.added.length + change.removed.length === 0) return null;
  return (
    <span className="type-data flex gap-1 text-[11px]">
      {change.added.length > 0 ? (
        <span className="text-[var(--cli-added)]">+{change.added.length}</span>
      ) : null}
      {change.removed.length > 0 ? (
        <span className="text-[var(--cli-removed)]">−{change.removed.length}</span>
      ) : null}
    </span>
  );
}

export function Stage({ className }: { className?: string }) {
  const t = useTranslations("cli");
  const { app, change, target, open } = useCli();
  const view = target.view;
  /** The demo app keeps its state while the visitor looks at another tab. */
  const [screensOpened, setScreensOpened] = React.useState(false);
  if (view === "screens" && !screensOpened) setScreensOpened(true);

  const counts: Partial<Record<View, { count: number; change?: Change }>> = app
    ? {
        api: { change: change?.routes, count: app.routes.length },
        database: { change: change?.tables, count: app.tables.length },
        files: { change: change?.files, count: Object.keys(app.files).length },
      }
    : {};

  /** On a phone the tabs scroll sideways: keep the open one whole. Never scrolls the page. */
  const tabs = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const list = tabs.current;
    const tab = document.getElementById(`cli-tab-${view}`);
    if (!list || !tab) return;
    const left = tab.getBoundingClientRect().left - list.getBoundingClientRect().left + list.scrollLeft;
    list.scrollTo({ left: left - (list.clientWidth - tab.offsetWidth) / 2 });
  }, [view]);

  const move = (event: React.KeyboardEvent) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    const next = VIEWS[(VIEWS.indexOf(view) + step + VIEWS.length) % VIEWS.length]!;
    open({ view: next });
    document.getElementById(`cli-tab-${next}`)?.focus({ preventScroll: true });
  };

  const needsApp = !app && view !== "picture";
  return (
    <div className={cn("flex min-w-0 flex-col", className)}>
      <div
        ref={tabs}
        role="tablist"
        aria-label={t("stage.title")}
        onKeyDown={move}
        className="flex shrink-0 gap-1 overflow-x-auto border-b border-border px-3 [scrollbar-width:none]"
      >
        {VIEWS.map((id) => {
          const on = id === view;
          const info = counts[id];
          return (
            <button
              key={id}
              type="button"
              role="tab"
              id={`cli-tab-${id}`}
              aria-selected={on}
              aria-controls="cli-panel"
              tabIndex={on ? 0 : -1}
              onClick={() => open({ view: id })}
              className={cn(
                "relative flex h-12 shrink-0 items-center gap-2 px-3 text-sm transition-colors duration-150 focus-visible:ring-inset focus-visible:ring-offset-0",
                on ? "text-foreground" : "text-muted hover:text-foreground",
              )}
            >
              {t(`stage.tabs.${id}`)}
              {info ? <span className="type-data text-xs text-muted">{info.count}</span> : null}
              <TabDelta change={info?.change} />
              {on ? (
                <span aria-hidden className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-[var(--brand-primary)]" />
              ) : null}
            </button>
          );
        })}
      </div>
      <Notice />
      <div
        role="tabpanel"
        id="cli-panel"
        aria-labelledby={`cli-tab-${view}`}
        className="relative min-h-0 flex-1"
      >
        {view === "picture" ? <Picture /> : null}
        {needsApp ? <Waiting /> : null}
        {app && screensOpened ? (
          <div className="h-full" hidden={view !== "screens"}>
            <Screens />
          </div>
        ) : null}
        {app && view === "files" ? <Files /> : null}
        {app && view === "database" ? <Database /> : null}
        {app && view === "api" ? <Api /> : null}
        {app && view === "terminal" ? <Terminal /> : null}
      </div>
    </div>
  );
}
