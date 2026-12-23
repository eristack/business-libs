"use client";

import { useTranslations } from "next-intl";
import * as React from "react";
import type { Picks } from "@/lib/cli/picks";
import {
  completeLine,
  createPromptPipe,
  emptyFs,
  playLines,
  promptOf,
  runShellLine,
  wantsPrompt,
  type ShellFs,
  type ShellWorld,
} from "@/lib/cli/shell";
import { OutputBlock, type TermLine } from "./output";

type Block = { id: number; lines: TermLine[]; expanded: boolean };

export type PaneApi = {
  busy: boolean;
  cwd: string;
  playing: boolean;
  finishPlay: () => void;
  run: (line: string) => Promise<void>;
  startPlay: () => Promise<void>;
};

export function TerminalPane({
  world,
  picks,
  apiRef,
  onFs,
  onInitAnswers,
  onPlaying,
  onBusy,
}: {
  world: ShellWorld;
  picks: Picks;
  apiRef: React.RefObject<PaneApi | null>;
  onFs: (fs: ShellFs) => void;
  onInitAnswers: (answers: Record<string, unknown> | null) => void;
  onPlaying: (playing: boolean) => void;
  onBusy: (busy: boolean) => void;
}) {
  const t = useTranslations("cliTerminal");
  const [fs, setFs] = React.useState<ShellFs>(() => emptyFs("~"));
  const [blocks, setBlocks] = React.useState<Block[]>(() => [
    {
      expanded: true,
      id: 0,
      lines: [
        { id: 1, kind: "muted", text: t("greeting1") },
        { id: 2, kind: "muted", text: t("greeting2") },
      ],
    },
  ]);
  const [input, setInput] = React.useState("");
  const [history, setHistory] = React.useState<string[]>([]);
  const [cursor, setCursor] = React.useState<number | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [prompting, setPrompting] = React.useState(false);
  const [playing, setPlaying] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const nextId = React.useRef(3);
  const fsRef = React.useRef(fs);
  const worldRef = React.useRef(world);
  const picksRef = React.useRef(picks);
  const pipeRef = React.useRef<ReturnType<typeof createPromptPipe> | null>(null);
  const playRef = React.useRef<{ stop: boolean; rest: string[] } | null>(null);
  const promptCount = React.useRef(0);
  const waiters = React.useRef<Array<() => void>>([]);
  const finishPlayRef = React.useRef<() => void>(() => {});

  React.useEffect(() => {
    fsRef.current = fs;
    worldRef.current = world;
    picksRef.current = picks;
  }, [fs, picks, world]);

  React.useEffect(() => {
    const node = scrollerRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [blocks, input, prompting]);

  const pushLines = (lines: Array<Omit<TermLine, "id">>, fresh = false) => {
    setBlocks((current) => {
      const made = lines.map((line) => ({ ...line, id: nextId.current++ }));
      if (fresh || current.length === 0) {
        return [...current, { expanded: false, id: nextId.current++, lines: made }];
      }
      const last = current.at(-1)!;
      return [...current.slice(0, -1), { ...last, lines: [...last.lines, ...made] }];
    });
  };

  const append = (kind: TermLine["kind"], text: string) => {
    const parts = text.replace(/\n$/, "").split("\n");
    pushLines(parts.map((part) => ({ kind, text: part })));
    if (text === "> " || text.endsWith("> ")) {
      promptCount.current += 1;
      for (const waiter of waiters.current.splice(0)) waiter();
    }
  };

  const echoAnswer = (line: string) => {
    setBlocks((current) => {
      const last = current.at(-1);
      const tail = last?.lines.at(-1);
      if (!last || !tail || (tail.text !== "> " && tail.text !== ">")) {
        return current;
      }
      const lines = [...last.lines.slice(0, -1), { ...tail, kind: "in" as const, text: `> ${line}` }];
      return [...current.slice(0, -1), { ...last, lines }];
    });
  };

  const copy = {
    helpShell: t("helpShell"),
    missingCat: t("missingCat"),
    missingFile: (command: string, file: string) => t("missingFile", { command, file }),
    notFound: (command: string) => t("notFound", { command }),
  };

  const run = async (line: string) => {
    if (!(prompting && pipeRef.current)) {
      pushLines([{ kind: "in", text: `${promptOf(fsRef.current)}${line}` }], true);
    }
    if (line.trim() && !prompting) setHistory((items) => [...items, line]);
    setCursor(null);
    setInput("");

    if (prompting && pipeRef.current) {
      echoAnswer(line);
      pipeRef.current.push(line);
      return;
    }

    const pipe = wantsPrompt(line) ? createPromptPipe() : null;
    pipeRef.current = pipe;
    promptCount.current = 0;
    setBusy(true);
    onBusy(true);
    setPrompting(Boolean(pipe));

    const result = await runShellLine(
      line,
      fsRef.current,
      worldRef.current,
      {
        stderr: (text) => append("err", text),
        stdout: (text) => append("out", text),
      },
      pipe ? { interactive: true, readLine: async () => null, stdin: pipe } : null,
      copy,
    );

    pipeRef.current = null;
    playRef.current = null;
    setPlaying(false);
    onPlaying(false);
    setPrompting(false);
    setBusy(false);
    onBusy(false);
    if (result.clear) {
      setBlocks([]);
    } else {
      setFs(result.fs);
      fsRef.current = result.fs;
      onFs(result.fs);
      if (result.skippedHost) append("muted", t("skippedHost"));
      if (result.initAnswers) onInitAnswers(result.initAnswers);
    }
  };

  const finishPlay = () => {
    const play = playRef.current;
    if (!play || play.stop) return;
    play.stop = true;
    for (const answer of play.rest.splice(0)) {
      echoAnswer(answer);
      pipeRef.current?.push(answer);
    }
    setPlaying(false);
    onPlaying(false);
    for (const waiter of waiters.current.splice(0)) waiter();
  };

  const startPlay = async () => {
    if (busy) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    playRef.current = { rest: playLines(picksRef.current, worldRef.current.rules), stop: false };
    setPlaying(true);
    onPlaying(true);
    const pending = run("eristack init");
    if (reduce) {
      if (promptCount.current === 0) {
        await new Promise<void>((resolve) => {
          waiters.current.push(resolve);
        });
      }
      finishPlay();
      await pending;
      return;
    }
    let consumed = 0;
    while (playRef.current && !playRef.current.stop) {
      if (promptCount.current <= consumed) {
        await new Promise<void>((resolve) => {
          waiters.current.push(resolve);
        });
      }
      const play = playRef.current;
      if (!play || play.stop) break;
      if (promptCount.current <= consumed) continue;
      consumed = promptCount.current;
      await new Promise((resolve) => window.setTimeout(resolve, 350));
      if (!playRef.current || playRef.current.stop) break;
      const next = playRef.current.rest.shift();
      if (next === undefined) break;
      echoAnswer(next);
      pipeRef.current?.push(next);
    }
    await pending;
  };

  React.useEffect(() => {
    finishPlayRef.current = finishPlay;
    apiRef.current = { busy, cwd: fs.cwd, finishPlay, playing, run, startPlay };
  });

  React.useEffect(() => {
    if (!playing) return;
    const stop = (event: Event) => {
      if (event instanceof KeyboardEvent && (event.ctrlKey || event.metaKey)) return;
      finishPlayRef.current();
    };
    window.addEventListener("keydown", stop);
    window.addEventListener("pointerdown", stop);
    return () => {
      window.removeEventListener("keydown", stop);
      window.removeEventListener("pointerdown", stop);
    };
  }, [playing]);

  const onKey = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (playing) finishPlay();
    if (event.key === "Enter") {
      event.preventDefault();
      if (busy && !prompting) return;
      void run(input);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (history.length === 0) return;
      const next = cursor === null ? history.length - 1 : Math.max(0, cursor - 1);
      setCursor(next);
      setInput(history[next] ?? "");
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (cursor === null) return;
      const next = cursor + 1;
      if (next >= history.length) {
        setCursor(null);
        setInput("");
      } else {
        setCursor(next);
        setInput(history[next] ?? "");
      }
      return;
    }
    if (event.key === "Tab") {
      event.preventDefault();
      const filled = completeLine(input, fsRef.current, worldRef.current);
      if (filled) setInput(filled);
      return;
    }
    if (event.ctrlKey && event.key.toLowerCase() === "c") {
      event.preventDefault();
      if (pipeRef.current) {
        pipeRef.current.end();
        append("muted", t("interrupted"));
      } else {
        setInput("");
      }
      return;
    }
    if (event.ctrlKey && event.key.toLowerCase() === "l") {
      event.preventDefault();
      setBlocks([]);
    }
  };

  const prompt = prompting ? "> " : promptOf(fs);

  return (
    <div
      className="flex min-h-[24rem] flex-1 flex-col overflow-hidden rounded-[var(--radius-card)] border border-border bg-[var(--specimen-bg)] text-[var(--specimen-fg)] lg:min-h-0"
      onMouseUp={() => {
        if (!window.getSelection()?.toString()) inputRef.current?.focus();
      }}
    >
      <div
        ref={scrollerRef}
        role="log"
        aria-label={t("pane")}
        className="type-data min-h-0 flex-1 overflow-auto px-3 py-3"
      >
        {blocks.map((block) => (
          <OutputBlock
            key={block.id}
            lines={block.lines}
            expanded={block.expanded}
            showAll={t("showAll")}
            linesLeft={(count) => t("linesLeft", { count })}
            onShowAll={() =>
              setBlocks((current) =>
                current.map((item) => (item.id === block.id ? { ...item, expanded: true } : item)),
              )
            }
          />
        ))}
      </div>
      <form
        className="flex shrink-0 items-center gap-2 border-t border-[color-mix(in_srgb,var(--specimen-fg)_12%,transparent)] px-3 py-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (busy && !prompting) return;
          void run(input);
        }}
      >
        <label className="sr-only" htmlFor="cli-terminal-input">
          {t("input")}
        </label>
        <span className="type-data shrink-0 text-[color-mix(in_srgb,var(--specimen-fg)_70%,transparent)]">
          {prompt}
        </span>
        <input
          ref={inputRef}
          id="cli-terminal-input"
          value={input}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={onKey}
          className="min-w-0 flex-1 bg-transparent font-mono text-[16px] text-[var(--specimen-fg)] outline-none"
        />
      </form>
    </div>
  );
}
