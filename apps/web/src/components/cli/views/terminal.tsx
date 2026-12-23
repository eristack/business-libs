"use client";

import { useTranslations } from "next-intl";
import * as React from "react";
import { resolvePicks, toQuery } from "@/lib/cli/picks";
import { emptyFs, explainButtonId, nextAddCapability, picksFromAnswers, type ShellFs } from "@/lib/cli/shell";
import { useCli } from "../cli-context";
import { TerminalPane, type PaneApi } from "../terminal/pane";
import { TerminalToolbar } from "../terminal/toolbar";

export function Terminal() {
  const t = useTranslations("cliTerminal");
  const { app, picks, rules, setPicks, source } = useCli();
  const apiRef = React.useRef<PaneApi | null>(null);
  const [initAnswers, setInitAnswers] = React.useState<Record<string, unknown> | null>(null);
  const [fs, setFs] = React.useState<ShellFs>(() => emptyFs("~"));
  const [playing, setPlaying] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  if (!app || !source) return null;

  const world = { answers: app.answers, rules, source };
  const mapped = initAnswers ? picksFromAnswers(initAnswers) : null;
  const canUse = Boolean(mapped && toQuery(mapped) !== toQuery(picks) && resolvePicks(rules, mapped).ok);
  const answersPath = fs.cwd ? "../answers.json" : "answers.json";
  const addCapability = nextAddCapability(fs, picks);
  const explainId = explainButtonId(rules);

  const run = (line: string) => {
    void apiRef.current?.run(line);
  };

  /** `doctor` and `add` work inside an app, so write it first. */
  const runInApp = async (line: string) => {
    if (!fs.cwd) await apiRef.current?.run("eristack init --answers answers.json");
    run(line);
  };

  return (
    <div className="flex min-h-[28rem] flex-col gap-3 p-3 lg:absolute lg:inset-0 lg:min-h-0">
      <TerminalToolbar
        addCapability={addCapability}
        explainId={explainId}
        playing={playing}
        disabled={busy && !playing}
        onAnswer={() => run("eristack init")}
        onPlay={() => {
          void apiRef.current?.startPlay();
        }}
        onFinish={() => apiRef.current?.finishPlay()}
        onPlan={() => run(`eristack plan --answers ${answersPath}`)}
        onDoctor={() => void runInApp("eristack doctor")}
        onExplain={() => run(`eristack explain ${explainId}`)}
        onAdd={() => void runInApp(`eristack add ${addCapability} --dry-run`)}
      />
      <TerminalPane
        apiRef={apiRef}
        picks={picks}
        world={world}
        onFs={setFs}
        onInitAnswers={setInitAnswers}
        onPlaying={setPlaying}
        onBusy={setBusy}
      />
      {canUse && mapped ? (
        <button
          type="button"
          onClick={() => {
            setPicks(mapped);
            setInitAnswers(null);
          }}
          className="h-9 shrink-0 self-start rounded-full border border-[var(--brand-primary)] px-4 text-[13px] text-foreground"
        >
          {t("useAnswers")}
        </button>
      ) : null}
    </div>
  );
}
