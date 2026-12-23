"use client";

import {
  DOCTOR_CHECKS,
  renderDoctorText,
  runDoctor,
  type DoctorFinding,
  type FileTree,
} from "@eristack/cli";
import { useTranslations } from "next-intl";
import * as React from "react";
import { cn } from "@/lib/cn";
import { useCli } from "../cli-context";
import { applyBreak, applyBreaks, DOCTOR_BREAKS, type DoctorBreakId } from "./breaks";
import { SectionShell, SectionWait } from "./shell";

function run(
  files: FileTree,
  catalog: { eristack: Record<string, string> },
  standards: Parameters<typeof runDoctor>[0]["standards"],
) {
  return runDoctor({ catalog, files, fixHints: true, standards });
}

function FindingCard({ finding }: { finding: DoctorFinding }) {
  const t = useTranslations("cliMore.doctor");
  return (
    <dl className="space-y-1 text-[13px]">
      <div>
        <dt className="text-xs text-muted">{t("check")}</dt>
        <dd className="type-data text-foreground">{finding.check}</dd>
      </div>
      <div>
        <dt className="text-xs text-muted">{t("severity")}</dt>
        <dd className="text-foreground">{finding.severity}</dd>
      </div>
      <div>
        <dt className="text-xs text-muted">{t("where")}</dt>
        <dd className="type-data text-foreground">
          {finding.file}:{finding.line}
        </dd>
      </div>
      <div>
        <dt className="text-xs text-muted">{t("message")}</dt>
        <dd className="text-foreground">{finding.message}</dd>
      </div>
      {finding.hint ? (
        <div>
          <dt className="text-xs text-muted">{t("hint")}</dt>
          <dd className="text-foreground">{finding.hint}</dd>
        </div>
      ) : null}
    </dl>
  );
}

function Context({
  before,
  after,
  file,
  line,
}: {
  before: string[];
  after: string[];
  file: string;
  line: number;
}) {
  return (
    <pre className="type-data max-h-[26rem] overflow-auto rounded-[var(--radius-control)] border border-border bg-surface-raised p-3 text-[13px] leading-5">
      <div className="mb-2 text-xs text-muted">
        {file}:{line}
      </div>
      {before.map((text, index) => (
        <div key={`b${index}`} className="text-muted">
          {text || " "}
        </div>
      ))}
      {after.map((text, index) => (
        <div
          key={`a${index}`}
          className={
            index === 0
              ? "bg-[color-mix(in_srgb,var(--cli-removed)_12%,transparent)] text-[var(--cli-removed)]"
              : "text-foreground"
          }
        >
          {text || " "}
        </div>
      ))}
    </pre>
  );
}

export function Doctor() {
  const t = useTranslations("cliMore.doctor");
  const { app, rules, source } = useCli();
  const [active, setActive] = React.useState<DoctorBreakId[]>(["float-money"]);
  const deferredApp = React.useDeferredValue(app);

  const available = React.useMemo(() => {
    if (!app) return new Map<DoctorBreakId, boolean>();
    return new Map(DOCTOR_BREAKS.map((item) => [item.id, applyBreak(app.files, item.id) !== null]));
  }, [app]);

  const chosen = DOCTOR_BREAKS.map((item) => item.id).filter(
    (id) => active.includes(id) && available.get(id),
  );

  const clean = React.useMemo(() => {
    if (!deferredApp || !source) return null;
    return run(deferredApp.files, source.catalog, rules.standards);
  }, [deferredApp, source, rules.standards]);

  const broken = React.useMemo(() => {
    if (!deferredApp || !source || active.length === 0) return null;
    const ids = DOCTOR_BREAKS.map((item) => item.id).filter((id) => active.includes(id));
    const next = applyBreaks(deferredApp.files, ids);
    return { ...next, report: run(next.files, source.catalog, rules.standards) };
  }, [deferredApp, source, rules.standards, active]);

  const pending = Boolean(app && deferredApp !== app);

  return (
    <SectionShell title={t("title")} lede={t("lede")}>
      {!app || !source || !clean ? (
        <SectionWait tall />
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-foreground">
            {t("clean", { checks: DOCTOR_CHECKS.length, errors: clean.errors })}
          </p>
          <pre className="type-data overflow-x-auto rounded-[var(--radius-control)] border border-border bg-surface-raised p-3 text-[13px] text-muted">
            {renderDoctorText(clean).trimEnd()}
          </pre>

          <div className="flex flex-wrap gap-2" role="group" aria-label={t("title")}>
            {DOCTOR_BREAKS.map((item) => {
              const enabled = available.get(item.id) === true;
              const on = chosen.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={on}
                  disabled={!enabled}
                  title={enabled ? undefined : t("missing")}
                  onClick={() =>
                    setActive((current) =>
                      current.includes(item.id)
                        ? current.filter((id) => id !== item.id)
                        : [...current, item.id],
                    )
                  }
                  className={cn(
                    "inline-flex h-8 items-center rounded-[var(--radius-control)] border px-2.5 text-[13px] disabled:opacity-50",
                    on
                      ? "border-[var(--border-strong)] bg-surface-raised text-foreground"
                      : "border-border text-muted hover:text-foreground",
                  )}
                >
                  {t(`breaks.${item.id}`)}
                </button>
              );
            })}
            {chosen.length > 0 ? (
              <button
                type="button"
                onClick={() => setActive([])}
                className="inline-flex h-8 items-center rounded-[var(--radius-control)] border border-border px-2.5 text-[13px] text-foreground hover:bg-surface-raised"
              >
                {t("repair")}
              </button>
            ) : null}
          </div>

          {DOCTOR_BREAKS.some((item) => available.get(item.id) === false) ? (
            <p className="text-xs text-muted">{t("missing")}</p>
          ) : null}

          {pending ? <p className="text-xs text-muted">{t("working")}</p> : null}

          {broken
            ? broken.applied.map((item) => {
                const finding =
                  broken.report.findings.find(
                    (entry) => entry.check === item.id && entry.file === item.file,
                  ) ?? broken.report.findings.find((entry) => entry.check === item.id);
                const line = finding?.line ?? item.line;
                const text = broken.files[finding?.file ?? item.file] ?? "";
                const lines = text.split("\n");
                const at = Math.max(0, line - 1);
                return (
                  <div
                    key={item.id}
                    className="grid gap-4 rounded-[var(--radius-card)] border border-border p-4 lg:grid-cols-2"
                  >
                    <Context
                      before={lines.slice(Math.max(0, at - 4), at)}
                      after={lines.slice(at, at + 5)}
                      file={finding?.file ?? item.file}
                      line={line}
                    />
                    {finding ? <FindingCard finding={finding} /> : null}
                  </div>
                );
              })
            : null}
        </div>
      )}
    </SectionShell>
  );
}
