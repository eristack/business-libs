"use client";

import * as React from "react";
import { buildApp, compareApps, type App, type AppChange, type CliSource } from "@/lib/cli/app";
import {
  choose as applyOption,
  DEFAULT_PICKS,
  fromQuery,
  toQuery,
  type CliRules,
  type OptionId,
  type Picks,
} from "@/lib/cli/picks";

export type View = "picture" | "screens" | "files" | "database" | "api" | "terminal";

/** A place in the workbench. Any part of the page can send the visitor there. */
export type Target = {
  view: View;
  /** Files: open this file, at this line. */
  file?: string;
  line?: number;
  /** Database: select this table. */
  table?: string;
  /** API: select this route, by its id (`POST /documents`). */
  route?: string;
  /** Show only what this layer brings. */
  layer?: string;
};

export type Notice = {
  /** Answers the CLI's rules changed along with it. */
  alsoChanged: Array<keyof Picks>;
  reason: string;
  picks: Picks;
};

type CliState = {
  rules: CliRules;
  picks: Picks;
  /** Null until the templates have arrived. */
  app: App | null;
  source: CliSource | null;
  /** True when the templates could not be loaded. */
  failed: boolean;
  /** The app before the last choice. */
  before: App | null;
  /** What the last choice changed. */
  change: AppChange | null;
  notice: Notice | null;
  target: Target;
  open: (target: Target) => void;
  choose: (option: OptionId) => void;
  setPicks: (picks: Picks) => void;
  rename: (name: string) => void;
  undo: () => void;
  dismiss: () => void;
  /** What choosing this option would change. */
  preview: (option: OptionId) => AppChange | null;
};

const CliContext = React.createContext<CliState | null>(null);

export function useCli(): CliState {
  const state = React.useContext(CliContext);
  if (!state) throw new Error("useCli needs CliProvider");
  return state;
}

/** The app, for views that only render once it is there. */
export function useApp(): App {
  const { app } = useCli();
  if (!app) throw new Error("useApp needs a loaded app");
  return app;
}

/** The address is read once, when the page opens. Later choices only write it. */
const noSubscribe = () => () => {};

type History = { picks: Picks; previous: Picks | null; notice: Notice | null };

export function CliProvider({ rules, children }: { rules: CliRules; children: React.ReactNode }) {
  const query = React.useSyncExternalStore(
    noSubscribe,
    () => window.location.search,
    () => "",
  );
  const [history, setHistory] = React.useState<History | null>(null);
  const [source, setSource] = React.useState<CliSource | null>(null);
  const [failed, setFailed] = React.useState(false);
  const [target, open] = React.useState<Target>({ view: "picture" });

  const initial = React.useMemo(() => fromQuery(rules, query) ?? DEFAULT_PICKS, [rules, query]);
  const picks = history?.picks ?? initial;
  const previous = history?.previous ?? null;

  React.useEffect(() => {
    let live = true;
    fetch("/cli-source.json")
      .then((response) => {
        if (!response.ok) throw new Error(String(response.status));
        return response.json() as Promise<CliSource>;
      })
      .then((loaded) => live && setSource(loaded))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, []);

  const build = React.useMemo(() => {
    if (!source) return null;
    const cache = new Map<string, App>();
    return (wanted: Picks) => {
      const key = `${toQuery(wanted)}#${wanted.name}`;
      const known = cache.get(key);
      if (known) return known;
      const built = buildApp(rules, source, wanted);
      if (cache.size > 60) cache.clear();
      cache.set(key, built);
      return built;
    };
  }, [rules, source]);

  const app = React.useMemo(() => build?.(picks) ?? null, [build, picks]);
  const before = React.useMemo(
    () => (build && previous ? build(previous) : null),
    [build, previous],
  );
  const change = React.useMemo(
    () => (app && before ? compareApps(before, app) : null),
    [app, before],
  );

  const commit = React.useCallback((next: History) => {
    setHistory(next);
    const text = toQuery(next.picks);
    window.history.replaceState(null, "", text ? `?${text}` : window.location.pathname);
  }, []);

  const state: CliState = {
    app,
    before,
    change,
    choose: (option) => {
      const result = applyOption(rules, picks, option);
      if (result.picks === picks) return;
      commit({
        notice:
          result.alsoChanged.length > 0 && result.reason
            ? { alsoChanged: result.alsoChanged, picks: result.picks, reason: result.reason }
            : null,
        picks: result.picks,
        previous: picks,
      });
    },
    dismiss: () => history && setHistory({ ...history, notice: null }),
    failed,
    notice: history?.notice ?? null,
    open,
    picks,
    preview: (option) => {
      if (!build || !app) return null;
      const result = applyOption(rules, picks, option);
      return result.picks === picks ? null : compareApps(app, build(result.picks));
    },
    rename: (name) => commit({ notice: null, picks: { ...picks, name }, previous: null }),
    rules,
    setPicks: (next) => commit({ notice: null, picks: next, previous: picks }),
    source,
    target,
    undo: () => previous && commit({ notice: null, picks: previous, previous: null }),
  };

  return <CliContext value={state}>{children}</CliContext>;
}
