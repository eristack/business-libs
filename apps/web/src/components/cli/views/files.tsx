"use client";

import { useTranslations } from "next-intl";
import * as React from "react";
import { CodePane } from "../files/code-pane";
import {
  allPaths,
  ancestorsOf,
  buildTree,
  defaultFile,
  fileText,
  flattenTree,
  layersOf,
  markOf,
  matchesFind,
  originOf,
  startsOpen,
  type FileEntry,
  type FolderNode,
} from "../files/model";
import { FileTree } from "../files/tree";
import { useApp, useCli } from "../cli-context";

export function Files() {
  const app = useApp();
  const { before, change, target } = useCli();
  const t = useTranslations("cliFiles");
  const layerName = useTranslations("cli.layers");
  const search = React.useRef<HTMLInputElement>(null);

  const [picked, setPicked] = React.useState<string | null>(target.file ?? null);
  const [mark, setMark] = React.useState<{ path: string; line: number } | null>(
    target.file && target.line ? { path: target.file, line: target.line } : null,
  );
  const [seenTarget, setSeenTarget] = React.useState({ file: target.file, line: target.line, layer: target.layer });
  const [query, setQuery] = React.useState("");
  const [layerPick, setLayerPick] = React.useState(target.layer ?? "");
  const [onlyChanged, setOnlyChanged] = React.useState(false);
  const [closed, setClosed] = React.useState<Record<string, boolean>>({});
  const [focusPath, setFocusPath] = React.useState(target.file ?? defaultFile(app));
  const [diffOn, setDiffOn] = React.useState(false);

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const node = event.target;
      if (node instanceof HTMLElement) {
        const tag = node.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || node.isContentEditable) return;
      }
      event.preventDefault();
      search.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (target.file !== seenTarget.file || target.line !== seenTarget.line || target.layer !== seenTarget.layer) {
    setSeenTarget({ file: target.file, line: target.line, layer: target.layer });
    if (target.file) {
      setPicked(target.file);
      setFocusPath(target.file);
      setDiffOn(false);
      setMark(target.line ? { path: target.file, line: target.line } : null);
    }
    if (target.layer !== seenTarget.layer) setLayerPick(target.layer ?? "");
  }

  const fallback = defaultFile(app);
  const wanted = picked ?? fallback;
  const openPath = fileText(wanted, app, before) != null ? wanted : fallback;
  const text = fileText(openPath, app, before) ?? "";
  const origin = originOf(openPath, app, before);
  const removed = app.files[openPath] == null && before?.files[openPath] != null;
  const canDiff = Boolean(before && change?.files.changed.includes(openPath) && before.files[openPath] != null);
  const showDiff = diffOn && canDiff;
  const markLine = mark && mark.path === openPath ? mark.line : null;

  const paths = allPaths(app, change);
  const entries: FileEntry[] = paths.flatMap((path) => {
    const body = fileText(path, app, before);
    if (body == null) return [];
    const fileOrigin = originOf(path, app, before);
    return [
      {
        path,
        name: path.split("/").at(-1) ?? path,
        layer: fileOrigin?.layer ?? "base",
        origin: fileOrigin,
        mark: markOf(path, change),
        text: body,
      },
    ];
  });
  const visible = entries.filter((entry) => matchesFind(entry, query, layerPick, onlyChanged && Boolean(change)));
  const tree = buildTree(visible);
  const changePaths = change
    ? [...change.files.added, ...change.files.changed, ...change.files.removed]
    : [];
  const filtering = query.length > 0 || layerPick.length > 0 || onlyChanged;
  const isOpen = (folder: FolderNode) => {
    if (filtering) return true;
    if (closed[folder.path] != null) return !closed[folder.path];
    return startsOpen(folder, openPath, changePaths);
  };
  const rows = flattenTree(tree, isOpen);
  const focused = rows.some((row) => row.node.path === focusPath) ? focusPath : (rows[0]?.node.path ?? openPath);
  const layers = layersOf(paths, app, before);
  if (layerPick && !layers.includes(layerPick)) layers.push(layerPick);

  const openFile = (path: string) => {
    setPicked(path);
    setFocusPath(path);
    setMark(null);
    setDiffOn(false);
    setClosed((current) => {
      const next = { ...current };
      for (const folder of ancestorsOf(path)) next[folder] = false;
      return next;
    });
  };

  const toggle = (folder: FolderNode) => {
    setClosed((current) => ({ ...current, [folder.path]: isOpen(folder) }));
  };

  const added = change?.files.added.length ?? 0;
  const changed = change?.files.changed.length ?? 0;
  const gone = change?.files.removed.length ?? 0;
  const hasChange = added + changed + gone > 0;
  const summary = [
    t("summaryAdded", { count: added }),
    t("summaryChanged", { count: changed }),
    t("summaryRemoved", { count: gone }),
  ].join(", ");

  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      <aside className="flex max-h-[40vh] min-h-0 w-full shrink-0 flex-col overflow-hidden border-b border-border lg:max-h-none lg:w-[280px] lg:border-r lg:border-b-0">
        <div className="flex shrink-0 flex-col gap-2 border-b border-border p-2">
          {hasChange ? (
            <button
              type="button"
              aria-pressed={onlyChanged}
              onClick={() => setOnlyChanged((value) => !value)}
              className="truncate text-left text-[12px] text-muted hover:text-foreground"
              title={onlyChanged ? t("showAll") : t("onlyChanged")}
            >
              {summary}
            </button>
          ) : null}
          <label className="block">
            <span className="sr-only">{t("search")}</span>
            <input
              ref={search}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("searchPlaceholder")}
              className="h-8 w-full rounded-[var(--radius-control)] border border-border bg-surface-raised px-2 text-[13px] text-foreground"
            />
          </label>
          <label className="flex items-center gap-2 text-[12px] text-muted">
            <span className="shrink-0">{t("parts")}</span>
            <select
              value={layerPick}
              onChange={(event) => setLayerPick(event.target.value)}
              className="h-8 min-w-0 flex-1 rounded-[var(--radius-control)] border border-border bg-surface-raised px-1.5 text-[13px] text-foreground"
            >
              <option value="">{t("allParts")}</option>
              {layers.map((layer) => (
                <option key={layer} value={layer}>
                  {layerName(layer)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <FileTree
          rows={rows}
          openPath={openPath}
          focusPath={focused}
          onFocusPath={setFocusPath}
          onToggle={toggle}
          onOpen={openFile}
        />
      </aside>
      <CodePane
        path={openPath}
        text={text}
        origin={origin}
        markLine={showDiff ? null : markLine}
        removed={removed}
        beforeText={canDiff ? (before?.files[openPath] ?? null) : null}
        showDiff={showDiff}
        canDiff={canDiff}
        onShowDiff={setDiffOn}
      />
    </div>
  );
}
