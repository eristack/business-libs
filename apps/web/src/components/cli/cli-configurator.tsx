"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { CliIllustration } from "@/components/cli/cli-illustrations";
import { Button } from "@/components/ui/button";
import { Specimen } from "@/components/ui/specimen";
import { cliData, type CliFollowUp, type CliQuestion } from "@/lib/cli-data";
import {
  activeFollowUps,
  answersJson,
  defaultAnswers,
  illustrationKey,
  initCommand,
  optionDisabledReason,
  planAnswers,
  selectOption,
  type CliAnswers,
} from "@/lib/cli-plan";
import { cn } from "@/lib/cn";

function MenuBlock({
  menu,
  answers,
  focus,
  onFocus,
  onSelect,
}: {
  menu: CliQuestion | CliFollowUp;
  answers: CliAnswers;
  focus: string;
  onFocus: (key: string) => void;
  onSelect: (menu: CliQuestion | CliFollowUp, value: string) => void;
}) {
  const t = useTranslations("cli");
  const selected = (() => {
    if (menu.id === "project") return ["prompt"];
    const value = (answers as unknown as Record<string, unknown>)[menu.id];
    if (typeof value === "string") return [value];
    if (Array.isArray(value)) return value.filter((item) => typeof item === "string");
    return [];
  })();

  return (
    <fieldset className="rounded-[var(--radius-card)] border border-border bg-surface-raised p-4">
      <legend className="px-1 text-sm font-medium text-foreground">{menu.question}</legend>
      <div className="mt-3 grid gap-2">
        {menu.options.map((option) => {
          const key = illustrationKey(menu.id, option.value);
          const reason = optionDisabledReason(answers, menu, option);
          const checked = selected.includes(option.value);
          const disabled = Boolean(reason) && !checked;
          return (
            <button
              key={option.value}
              type="button"
              aria-disabled={disabled}
              onClick={() => {
                onFocus(key);
                if (!disabled) onSelect(menu, option.value);
              }}
              onFocus={() => onFocus(key)}
              className={cn(
                "rounded-[var(--radius-control)] border px-3 py-2 text-left transition-colors",
                checked
                  ? "border-[var(--brand-primary-action)] bg-surface"
                  : "border-border hover:bg-surface",
                disabled && "cursor-not-allowed opacity-55",
                focus === key && "ring-2 ring-[var(--brand-primary-action)]/40",
              )}
            >
              <span className="block text-sm text-foreground">{option.label}</span>
              <span className="mt-1 block text-[13px] leading-relaxed text-muted">
                {option.effect}
              </span>
              {reason ? (
                <span className="mt-1 block text-[12px] text-muted">
                  {t("disabled")}: {reason}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function CliConfigurator() {
  const t = useTranslations("cli");
  const [answers, setAnswers] = useState<CliAnswers>(() => defaultAnswers());
  const [focus, setFocus] = useState("archetype:document-erp");
  const plan = useMemo(() => planAnswers(answers), [answers]);
  const json = useMemo(
    () => `${JSON.stringify(answersJson(answers), null, 2)}\n`,
    [answers],
  );
  const command = useMemo(() => initCommand(answers), [answers]);
  const followUps = activeFollowUps(answers);
  const focusTitle = focus.replace(":", " · ");

  const onSelect = (menu: CliQuestion | CliFollowUp, value: string) => {
    const option = menu.options.find((item) => item.value === value);
    if (!option) return;
    setAnswers((current) => selectOption(current, menu, option));
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
      <div className="grid gap-4">
        {cliData.questions.map((question) => (
          <div key={question.id} className="grid gap-4">
            <MenuBlock
              menu={question}
              answers={answers}
              focus={focus}
              onFocus={setFocus}
              onSelect={onSelect}
            />
            {question.id === "project" ? (
              <div className="rounded-[var(--radius-card)] border border-border bg-surface-raised p-4">
                <p className="text-sm font-medium text-foreground">{t("projectFields")}</p>
                <label className="mt-3 block text-sm text-muted">
                  {t("projectName")}
                  <input
                    className="mt-1 w-full rounded-[var(--radius-control)] border border-border bg-surface px-3 py-2 text-foreground"
                    value={answers.project.name}
                    onChange={(event) =>
                      setAnswers((current) => ({
                        ...current,
                        project: { ...current.project, name: event.target.value },
                      }))
                    }
                  />
                </label>
                <label className="mt-3 block text-sm text-muted">
                  {t("projectScope")}
                  <input
                    className="mt-1 w-full rounded-[var(--radius-control)] border border-border bg-surface px-3 py-2 text-foreground"
                    value={answers.project.scope ?? ""}
                    placeholder="@acme"
                    onChange={(event) =>
                      setAnswers((current) => ({
                        ...current,
                        project: {
                          ...current.project,
                          scope: event.target.value.trim() ? event.target.value : null,
                        },
                      }))
                    }
                  />
                </label>
                <label className="mt-3 block text-sm text-muted">
                  {t("extraLocales")}
                  <input
                    className="mt-1 w-full rounded-[var(--radius-control)] border border-border bg-surface px-3 py-2 text-foreground"
                    value={answers.project.extraLocales.join(", ")}
                    onChange={(event) =>
                      setAnswers((current) => ({
                        ...current,
                        project: {
                          ...current.project,
                          extraLocales: event.target.value
                            .split(",")
                            .map((item) => item.trim())
                            .filter(Boolean),
                        },
                      }))
                    }
                  />
                </label>
                <label className="mt-3 flex items-center gap-2 text-sm text-foreground">
                  <input
                    type="checkbox"
                    checked={answers.project.gitInit}
                    onChange={(event) =>
                      setAnswers((current) => ({
                        ...current,
                        project: { ...current.project, gitInit: event.target.checked },
                      }))
                    }
                  />
                  {t("gitInit")}
                </label>
                <label className="mt-2 flex items-center gap-2 text-sm text-foreground">
                  <input
                    type="checkbox"
                    checked={answers.project.install}
                    onChange={(event) =>
                      setAnswers((current) => ({
                        ...current,
                        project: { ...current.project, install: event.target.checked },
                      }))
                    }
                  />
                  {t("install")}
                </label>
              </div>
            ) : null}
            {(question.followUps ?? [])
              .filter((followUp) => followUps.some((item) => item.id === followUp.id))
              .map((followUp) => (
                <MenuBlock
                  key={followUp.id}
                  menu={followUp}
                  answers={answers}
                  focus={focus}
                  onFocus={setFocus}
                  onSelect={onSelect}
                />
              ))}
          </div>
        ))}
        {followUps
          .filter((followUp) => !cliData.questions.some((q) => q.followUps?.some((f) => f.id === followUp.id)))
          .map((followUp) => (
            <MenuBlock
              key={followUp.id}
              menu={followUp}
              answers={answers}
              focus={focus}
              onFocus={setFocus}
              onSelect={onSelect}
            />
          ))}
      </div>

      <aside className="grid h-fit gap-4 lg:sticky lg:top-24">
        <div className="rounded-[var(--radius-card)] border border-border bg-surface-raised p-4">
          <p className="text-sm font-medium text-foreground">{t("illustration")}</p>
          <div className="mt-3">
            <CliIllustration illustrationId={focus} title={focusTitle} />
          </div>
        </div>

        <div className="rounded-[var(--radius-card)] border border-border bg-surface-raised p-4">
          <p className="text-sm font-medium text-foreground">{t("standards")}</p>
          <ul className="mt-3 grid gap-2">
            {cliData.standards.map((standard) => (
              <li key={standard.id} className="text-[13px] leading-relaxed text-muted">
                <span className="text-foreground">{standard.title}</span>
                {" — "}
                {t("alwaysOn")}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-[var(--radius-card)] border border-border bg-surface-raised p-4">
          <p className="text-sm font-medium text-foreground">{t("plan")}</p>
          {plan.ok ? (
            <p className="mt-2 text-[13px] text-muted">{t("planOk")}</p>
          ) : (
            <p className="mt-2 text-[13px] text-foreground">
              {t("planBlocked")}: {plan.reason}
            </p>
          )}
          <p className="mt-3 text-[12px] uppercase tracking-wide text-muted">{t("layers")}</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {plan.layers.map((layer) => (
              <li
                key={layer}
                className="rounded-full border border-border bg-surface px-2.5 py-1 type-data text-[12px]"
              >
                {layer}
              </li>
            ))}
          </ul>
          {plan.omitted.length > 0 ? (
            <>
              <p className="mt-3 text-[12px] uppercase tracking-wide text-muted">{t("omitted")}</p>
              <p className="mt-1 text-[13px] text-muted">{plan.omitted.join(", ")}</p>
            </>
          ) : null}
          {plan.warnings.map((warning) => (
            <p key={warning} className="mt-2 text-[13px] text-muted">
              {warning}
            </p>
          ))}
        </div>

        <Specimen code={json} lang="json" caption={t("answersCaption")} copy />
        <Specimen code={command} lang="bash" caption={t("commandCaption")} copy />
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setAnswers(defaultAnswers());
            setFocus("archetype:document-erp");
          }}
        >
          {t("reset")}
        </Button>
      </aside>
    </div>
  );
}
