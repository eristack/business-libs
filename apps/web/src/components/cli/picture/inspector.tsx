"use client";

import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import { excerptOf, flowsOf, type Flow, type NodeId } from "@/lib/cli/flows";
import { cn } from "@/lib/cn";
import { useCli } from "../cli-context";
import { LayerDot } from "../layer-tag";
import { layersOf } from "./parts";

const link = "text-left text-[var(--accent-text)] hover:underline";
const quiet =
  "h-8 rounded-[var(--radius-control)] border border-border px-3 text-[13px] text-foreground transition-colors duration-150 hover:border-[var(--border-strong)] disabled:text-muted disabled:opacity-60";

function Back({ onClick }: { onClick: () => void }) {
  const t = useTranslations("cliPicture");
  return (
    <button type="button" onClick={onClick} className="mb-3 flex items-center gap-1.5 text-[13px] text-muted hover:text-foreground">
      <ArrowLeft className="size-3.5" /> {t("back")}
    </button>
  );
}

/** The start: what can be done here, and the requests this app can answer. */
export function FlowList({ onStart }: { onStart: (id: string) => void }) {
  const t = useTranslations("cliPicture");
  const { picks } = useCli();
  return (
    <div>
      <h2 className="text-sm font-medium text-foreground">{t("follow")}</h2>
      <p className="mt-1 text-[13px] leading-5 text-muted">{t("followHint")}</p>
      <ul className="mt-3 space-y-1">
        {flowsOf(picks).map((flow) => (
          <li key={flow.id}>
            <button
              type="button"
              onClick={() => onStart(flow.id)}
              className="flex min-h-9 w-full items-center gap-2.5 rounded-[var(--radius-control)] px-2.5 py-1.5 text-left text-[13px] text-foreground transition-colors duration-150 hover:bg-surface-raised"
            >
              <LayerDot layer={flow.layer} />
              {t(`flows.${flow.id}.title`)}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FlowSteps({
  flow,
  at,
  onStep,
  onBack,
}: {
  flow: Flow;
  at: number;
  onStep: (index: number) => void;
  onBack: () => void;
}) {
  const t = useTranslations("cliPicture");
  const { app, open, picks } = useCli();
  const web = picks.frontend === "react";
  return (
    <div>
      <Back onClick={onBack} />
      <h2 className="flex items-center gap-2 text-sm font-medium text-foreground">
        <LayerDot layer={flow.layer} /> {t(`flows.${flow.id}.title`)}
      </h2>
      {flow.route ? (
        <button type="button" className={cn(link, "type-data mt-1 text-xs")} onClick={() => open({ route: flow.route, view: "api" })}>
          {flow.route}
        </button>
      ) : null}
      <ol className="mt-3 space-y-1">
        {flow.steps.map((step, index) => {
          const on = index === at;
          const excerpt = on && app ? excerptOf(app, step) : null;
          const text = t(`flows.${flow.id}.${step.at === "client" && !web ? "clientApi" : step.id}`);
          const place = step.at === "client" && !web ? "clientApi" : step.at;
          return (
            <li key={step.id} className={cn("rounded-[var(--radius-control)] border", on ? "border-border bg-surface-raised" : "border-transparent")}>
              <button
                type="button"
                aria-current={on ? "step" : undefined}
                onClick={() => onStep(index)}
                className={cn("flex w-full gap-2.5 px-2.5 py-2 text-left text-[13px] leading-5", on ? "text-foreground" : "text-muted hover:text-foreground")}
              >
                <span className="type-data w-3 shrink-0 text-xs leading-5">{index + 1}</span>
                <span className="min-w-0">
                  <span className="block">{t(`nodes.${place}.title`)}</span>
                  {on ? null : <span className="block truncate text-xs">{text}</span>}
                </span>
              </button>
              {on ? (
                <div className="px-2.5 pb-3 pl-8">
                  <p aria-live="polite" className="text-[13px] leading-5 text-muted">
                    {text}
                  </p>
                  {excerpt ? (
                    <>
                      <pre
                        tabIndex={0}
                        className="type-data mt-2.5 overflow-x-auto rounded-[6px] border border-border bg-surface p-2.5 text-[11px] leading-[18px] text-foreground [scrollbar-width:thin]"
                      >
                        {excerpt.text}
                      </pre>
                      <button
                        type="button"
                        className={cn(link, "type-data mt-1.5 break-all text-[11px]")}
                        onClick={() => open({ file: excerpt.file, line: excerpt.line, view: "files" })}
                      >
                        {excerpt.file}:{excerpt.line}
                      </button>
                    </>
                  ) : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
      <div className="mt-3 flex gap-2">
        <button type="button" className={quiet} disabled={at === 0} onClick={() => onStep(at - 1)}>
          {t("previous")}
        </button>
        <button type="button" className={quiet} disabled={at === flow.steps.length - 1} onClick={() => onStep(at + 1)}>
          {t("next")}
        </button>
      </div>
    </div>
  );
}

const SHOWN = 8;

export function PartDetails({ id, onBack, onStart }: { id: NodeId; onBack: () => void; onStart: (id: string) => void }) {
  const t = useTranslations("cliPicture");
  const { app, open, picks } = useCli();
  const name = id === "client" && picks.frontend !== "react" ? "clientApi" : id;
  const layers = layersOf(id, picks);
  // "base" is in every app, so its files say nothing about one part.
  const mine = (layer: string) => layer !== "base" && layers.includes(layer);
  const files = app ? Object.entries(app.origins).filter(([, origin]) => mine(origin.layer)) : [];
  const layer = files[0]?.[1].layer;
  const tables = (app?.tables ?? []).filter((table) => id === "database" || mine(table.layer));
  const routes = (app?.routes ?? []).filter((route) => mine(route.layer) && id !== "database");
  const flows = flowsOf(picks).filter((flow) => flow.steps.some((step) => step.at === id));

  return (
    <div>
      <Back onClick={onBack} />
      <h2 className="flex items-center gap-2 text-sm font-medium text-foreground">
        <LayerDot layer={layers.find((item) => app?.result.layers.includes(item as never)) ?? "base"} /> {t(`nodes.${name}.title`)}
      </h2>
      <p className="mt-1.5 text-[13px] leading-5 text-muted">{t(`nodes.${name}.text`)}</p>

      {flows.length > 0 ? (
        <section className="mt-5">
          <h3 className="text-xs text-muted">{t("requestsHere")}</h3>
          <ul className="mt-1.5 space-y-1 text-[13px]">
            {flows.map((flow) => (
              <li key={flow.id}>
                <button type="button" className={link} onClick={() => onStart(flow.id)}>
                  {t(`flows.${flow.id}.title`)}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {routes.length > 0 ? (
        <section className="mt-5">
          <h3 className="text-xs text-muted">{t("routes", { count: routes.length })}</h3>
          <ul className="mt-1.5 space-y-1">
            {routes.slice(0, SHOWN).map((route) => (
              <li key={route.id}>
                <button type="button" className={cn(link, "type-data break-all text-xs")} onClick={() => open({ route: route.id, view: "api" })}>
                  {route.id}
                </button>
              </li>
            ))}
          </ul>
          {routes.length > SHOWN ? <p className="mt-1 text-xs text-muted">{t("more", { count: routes.length - SHOWN })}</p> : null}
        </section>
      ) : null}

      {tables.length > 0 ? (
        <section className="mt-5">
          <h3 className="text-xs text-muted">{t("tables", { count: tables.length })}</h3>
          <ul className="mt-1.5 space-y-1">
            {tables.slice(0, SHOWN).map((table) => (
              <li key={table.name}>
                <button type="button" className={cn(link, "type-data break-all text-xs")} onClick={() => open({ table: table.name, view: "database" })}>
                  {table.name}
                </button>
              </li>
            ))}
          </ul>
          {tables.length > SHOWN ? <p className="mt-1 text-xs text-muted">{t("more", { count: tables.length - SHOWN })}</p> : null}
        </section>
      ) : null}

      {layer ? (
        <button type="button" className={cn(quiet, "mt-5")} onClick={() => open({ layer, view: "files" })}>
          {t("files", { count: files.length })}
        </button>
      ) : null}
    </div>
  );
}
