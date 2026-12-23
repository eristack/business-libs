"use client";

import { ArrowLeftRight, Check, Lock } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { cn } from "@/lib/cn";
import { layerColor, OPTION_LAYERS } from "@/lib/cli/layers";
import { COSTING, MENU, OFF } from "@/lib/cli/menu";
import {
  DEFAULT_PICKS,
  isPicked,
  isProjectName,
  resolvePicks,
  toggle,
  type OptionId,
} from "@/lib/cli/picks";
import { useCli } from "./cli-context";

type OptionKey = "label" | "hint";

export function useOptionText() {
  const t = useTranslations("cli.options");
  return React.useCallback(
    (option: OptionId, key: OptionKey = "label") => {
      const [question, value] = option.split("=") as [string, string];
      return t(`${question}.${value}.${key}`);
    },
    [t],
  );
}

function LayerDot({ option, on }: { option: OptionId; on: boolean }) {
  return (
    <span
      aria-hidden
      className="size-2 shrink-0 rounded-full transition-colors duration-150"
      style={{
        background: on ? layerColor(OPTION_LAYERS[option] ?? "base") : "transparent",
        boxShadow: `inset 0 0 0 1.5px ${on ? "transparent" : "var(--border-strong)"}`,
      }}
    />
  );
}

/** Shows what an option would add while the pointer or the keyboard is on it. */
function usePreview(option: OptionId) {
  const { preview, app } = useCli();
  const [active, setActive] = React.useState(false);
  const timer = React.useRef<number | undefined>(undefined);
  const change = React.useMemo(
    () => (active && app ? preview(option) : null),
    // The preview only depends on the current app and the option.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [active, app, option],
  );
  const show = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setActive(true), 90);
  };
  const hide = () => {
    window.clearTimeout(timer.current);
    setActive(false);
  };
  return { change, handlers: { onBlur: hide, onFocus: show, onPointerEnter: show, onPointerLeave: hide } };
}

function Delta({ added, removed }: { added: number; removed: number }) {
  if (added === 0 && removed === 0) return null;
  return (
    <span className="type-data flex shrink-0 gap-1.5 text-[11px]">
      {added > 0 ? <span className="text-[var(--cli-added)]">+{added}</span> : null}
      {removed > 0 ? <span className="text-[var(--cli-removed)]">−{removed}</span> : null}
    </span>
  );
}

function useBlocked(option: OptionId): boolean {
  const { rules, picks } = useCli();
  return React.useMemo(
    () => !isPicked(picks, option) && !resolvePicks(rules, toggle(picks, option)).ok,
    [rules, picks, option],
  );
}

function Segment({ option, group }: { option: OptionId; group: string }) {
  const { picks, choose } = useCli();
  const text = useOptionText();
  const on = isPicked(picks, option);
  const blocked = useBlocked(option);
  const { change, handlers } = usePreview(option);
  return (
    <label
      className={cn(
        "relative flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-[13px] transition-colors duration-150",
        "has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
        on ? "bg-surface-raised text-foreground shadow-[inset_0_0_0_1px_var(--border-strong)]" : "text-muted hover:text-foreground",
      )}
      title={text(option, "hint")}
      {...handlers}
    >
      <input
        type="radio"
        name={`cli-${group}`}
        className="sr-only"
        checked={on}
        onChange={() => choose(option)}
      />
      <span className="truncate">{text(option)}</span>
      {blocked ? <ArrowLeftRight aria-hidden className="size-3 opacity-60" /> : null}
      {change && !on ? (
        <span className="pointer-events-none absolute -top-2 right-1 rounded-full border border-border bg-surface-raised px-1.5">
          <Delta added={change.files.added.length} removed={change.files.removed.length} />
        </span>
      ) : null}
    </label>
  );
}

function Switch({ option, children }: { option: OptionId; children?: React.ReactNode }) {
  const { picks, choose } = useCli();
  const t = useTranslations("cli");
  const text = useOptionText();
  const on = isPicked(picks, option);
  const blocked = useBlocked(option);
  const flip = on && OFF[option] ? OFF[option] : option;
  const { change, handlers } = usePreview(flip);
  return (
    <div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => choose(flip)}
        title={text(option, "hint")}
        className={cn(
          "group flex h-8 w-full items-center gap-2.5 rounded-lg px-2 text-left text-[13px] transition-colors duration-150 hover:bg-surface-raised",
          on ? "text-foreground" : "text-muted hover:text-foreground",
        )}
        {...handlers}
      >
        <LayerDot option={option} on={on} />
        <span className="min-w-0 flex-1 truncate">{text(option)}</span>
        {change ? (
          <Delta added={change.files.added.length} removed={change.files.removed.length} />
        ) : blocked ? (
          <ArrowLeftRight aria-label={t("rail.switchesOthers")} className="size-3.5 shrink-0 opacity-60" />
        ) : on ? (
          <Check aria-hidden className="size-3.5 shrink-0 text-[var(--accent-text)]" />
        ) : null}
      </button>
      {on ? children : null}
    </div>
  );
}

function Costing() {
  const { picks, setPicks } = useCli();
  const t = useTranslations("cli");
  return (
    <label className="mb-1 ml-6 flex items-center gap-2 pr-2 text-xs text-muted">
      {t("rail.costing")}
      <select
        value={picks.costing}
        onChange={(event) => setPicks({ ...picks, costing: event.target.value })}
        className="h-7 min-w-0 flex-1 rounded-lg border border-border bg-surface-raised px-1.5 text-xs text-foreground"
      >
        {COSTING.map((id) => (
          <option key={id} value={id}>
            {t(`options.costing.${id}`)}
          </option>
        ))}
      </select>
    </label>
  );
}

function ProjectName() {
  const { picks, rename } = useCli();
  const t = useTranslations("cli");
  const [draft, setDraft] = React.useState<string | null>(null);
  const value = draft ?? picks.name;
  const valid = isProjectName(value);
  return (
    <label className="block text-xs text-muted">
      {t("rail.name")}
      <input
        value={value}
        spellCheck={false}
        autoCapitalize="none"
        autoComplete="off"
        maxLength={40}
        aria-invalid={!valid}
        placeholder={DEFAULT_PICKS.name}
        onChange={(event) => {
          const next = event.target.value.toLowerCase().replace(/[\s_]+/g, "-");
          setDraft(next);
          if (isProjectName(next)) rename(next);
        }}
        onBlur={() => setDraft(null)}
        className={cn(
          "type-data mt-1.5 h-9 w-full rounded-[var(--radius-control)] border bg-surface-raised px-3 text-foreground",
          valid ? "border-border" : "border-[var(--cli-removed)]",
        )}
      />
      {valid ? null : <span className="mt-1 block text-[var(--cli-removed)]">{t("rail.nameRule")}</span>}
    </label>
  );
}

export function Rail({ className }: { className?: string }) {
  const { picks } = useCli();
  const t = useTranslations("cli");
  return (
    <form
      aria-label={t("rail.title")}
      onSubmit={(event) => event.preventDefault()}
      className={cn("space-y-4 p-4", className)}
    >
      <ProjectName />
      {MENU.map((group) => {
        const switches =
          group.showSwitches && !isPicked(picks, group.showSwitches) ? [] : group.switches;
        return (
          <fieldset key={group.id} className="min-w-0">
            <legend className="mb-1.5 px-0.5 text-xs text-muted">{t(`rail.groups.${group.id}`)}</legend>
            {group.choice.length > 0 ? (
              <div className="flex gap-1 rounded-[var(--radius-control)] border border-border bg-neutral p-0.5">
                {group.choice.map((option) => (
                  <Segment key={option} option={option} group={group.id} />
                ))}
              </div>
            ) : null}
            <div className={group.choice.length > 0 && switches.length > 0 ? "mt-1" : undefined}>
              {group.always ? (
                <p
                  className="flex h-8 items-center gap-2.5 px-2 text-[13px] text-foreground"
                  title={t(`rail.always.${group.always}.hint`)}
                >
                  <span
                    aria-hidden
                    className="size-2 shrink-0 rounded-full"
                    style={{ background: layerColor(group.always === "documents" ? "module-documents" : "base") }}
                  />
                  <span className="flex-1">{t(`rail.always.${group.always}.label`)}</span>
                  <Lock aria-label={t("rail.alwaysOn")} className="size-3.5 text-muted" />
                </p>
              ) : null}
              {switches.map((option) => (
                <Switch key={option} option={option}>
                  {option === "modules=inventory" ? <Costing /> : null}
                </Switch>
              ))}
            </div>
          </fieldset>
        );
      })}
    </form>
  );
}
