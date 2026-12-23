"use client";

import { Building2, HardDrive, KeyRound, Landmark, Mail, MonitorCheck, Plug } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { layerColor } from "@/lib/cli/layers";
import type { NodeId } from "@/lib/cli/flows";
import type { Picks } from "@/lib/cli/picks";
import { cn } from "@/lib/cn";
import { useCli } from "../cli-context";
import { LayerDot } from "../layer-tag";
import {
  DocumentsDrawing,
  EmailDrawing,
  FilesDrawing,
  LedgerDrawing,
  PaymentDrawing,
  StockDrawing,
  TerminalDrawing,
  WindowDrawing,
} from "./drawings";
import { Links, type Place } from "./links";
import { layersOf } from "./parts";

const COMPANIES = ["acme", "beta", "gamma"];

type PartProps = {
  id: NodeId;
  title?: string;
  className?: string;
  children?: React.ReactNode;
};

export function Scene({
  selected,
  active,
  onSelect,
}: {
  selected: NodeId | null;
  /** The step being shown, and where the request came from. */
  active: { from: NodeId | null; to: NodeId } | null;
  onSelect: (id: NodeId) => void;
}) {
  const t = useTranslations("cliPicture");
  const options = useTranslations("cli.options");
  const { app, before, picks } = useCli();
  const scene = React.useRef<HTMLDivElement>(null);
  const [company, setCompany] = React.useState(COMPANIES[0]!);

  /** On a desktop the scene scrolls on its own. Keep the current step in sight. */
  const step = active?.to;
  React.useEffect(() => {
    const box = scene.current?.parentElement;
    const node = step && box?.querySelector(`[data-node="${step}"]`);
    if (!box || !node) return;
    const [outer, inner] = [box.getBoundingClientRect(), node.getBoundingClientRect()];
    if (inner.bottom > outer.bottom) box.scrollBy({ behavior: "smooth", top: inner.bottom - outer.bottom + 24 });
    else if (inner.top < outer.top) box.scrollBy({ behavior: "smooth", top: inner.top - outer.top - 24 });
  }, [step]);

  const react = picks.frontend === "react";
  const many = picks.tenancy === "schema-per-tenant";
  const has = (module: string) => picks.modules.includes(module);
  const signs = (extra: string) => picks.signIn.includes(extra);
  const host = many ? `${company}.example.com` : react ? "app.example.com" : "api.example.com";
  const gateway = picks.gateway === "vercel";

  const isNew = (id: NodeId) => {
    if (!before || !app) return false;
    const old = new Set<string>(before.result.layers);
    const now = new Set<string>(app.result.layers);
    return layersOf(id, picks).some((layer) => now.has(layer) && !old.has(layer));
  };

  const part = ({ id, title, className, children }: PartProps) => (
    <button
      type="button"
      data-node={id}
      aria-pressed={selected === id}
      onClick={() => onSelect(id)}
      className={cn(
        "cli-part relative flex flex-col items-stretch rounded-[var(--radius-control)] border bg-surface-raised p-2.5 text-left text-xs text-muted transition-colors duration-150 hover:border-[var(--border-strong)]",
        active?.to === id || selected === id ? "border-[var(--brand-primary)]" : "border-border",
        isNew(id) && "outline outline-1 outline-offset-2 outline-[var(--cli-added)]",
        className,
      )}
    >
      {title ? (
        <span className="mb-2 flex items-center gap-1.5 text-[13px] font-medium leading-4 text-foreground">
          <LayerDot layer={layersOf(id, picks)[0] ?? "base"} />
          {title}
        </span>
      ) : null}
      {children}
    </button>
  );
  const small = (id: NodeId, Icon: typeof Mail) =>
    part({
      children: (
        <span className="flex items-center gap-2">
          <Icon className="size-4 shrink-0" style={{ color: layerColor(layersOf(id, picks)[0] ?? "base") }} />
          <span className="text-[13px] leading-4 text-foreground">{t(`nodes.${id}.title`)}</span>
        </span>
      ),
      className: "min-w-[8.5rem] flex-1",
      id,
    });

  const around: Array<[NodeId, typeof Mail, boolean]> = [
    ["qa", MonitorCheck, picks.qa === "playwright"],
    ["google", KeyRound, signs("oauth-client")],
    ["inbox", Mail, has("messaging") || signs("magic-link")],
    ["partner", Plug, signs("api-keys")],
    ["bank", Landmark, has("payments")],
    ["operator", Building2, many],
  ];
  const outside = around.filter(([, , shown]) => shown);

  const door: Place = gateway ? "gateway" : "api";
  const lines: Array<{ from: Place; to: Place }> = [
    { from: "client", to: door },
    ...outside
      .filter(([id]) => id !== "qa")
      .map(([id]) => ({ from: id as Place, to: "api" as Place })),
    ...(gateway ? [{ from: "gateway" as Place, to: "api" as Place }] : []),
    { from: "api", to: "database" },
    ...(has("files") ? [{ from: "api" as Place, to: "storage" as Place }] : []),
  ];

  const orm = (id: string) => (id === "drizzle" ? "Drizzle" : "Prisma");
  const other = picks.orm === "drizzle" ? "prisma" : "drizzle";

  return (
    <div ref={scene} className="relative space-y-9 p-4 md:p-6">
      <Links
        scene={scene}
        shape={shapeOf(picks)}
        lines={lines}
        active={active?.from && active.from !== active.to ? { from: active.from, to: active.to } : null}
      />

      <div className="relative flex flex-wrap items-start gap-3">
        <div className="w-full sm:w-[21rem]">
          {many ? (
            <div role="group" aria-label={t("companies")} className="mb-2 flex gap-1.5">
              {COMPANIES.map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={id === company}
                  onClick={() => setCompany(id)}
                  className={cn(
                    "type-data h-7 rounded-full border px-2.5 text-xs transition-colors duration-150",
                    id === company
                      ? "border-[var(--brand-primary)] bg-surface-raised text-foreground"
                      : "border-border bg-surface text-muted hover:text-foreground",
                  )}
                >
                  {id}
                </button>
              ))}
            </div>
          ) : null}
          <div className="relative">
            {many ? (
              <>
                <span aria-hidden className="absolute inset-0 translate-x-3 translate-y-3 rounded-[var(--radius-control)] border border-border bg-surface" />
                <span aria-hidden className="absolute inset-0 translate-x-1.5 translate-y-1.5 rounded-[var(--radius-control)] border border-border bg-surface" />
              </>
            ) : null}
            {part({
              children: react ? <WindowDrawing host={host} /> : <TerminalDrawing host={host} />,
              className: "w-full",
              id: "client",
              title: t(react ? "nodes.client.title" : "nodes.clientApi.title"),
            })}
          </div>
          {react && picks.buildOrder === "backseat-first" ? (
            <div className={cn("relative", many ? "mt-6" : "mt-3")}>
              {part({
                children: <span className="block leading-4">{t("drawings.backseat")}</span>,
                className: "w-full",
                id: "backseat",
                title: t("nodes.backseat.title"),
              })}
            </div>
          ) : null}
        </div>
        {outside.length > 0 ? (
          <div className="flex min-w-0 flex-1 basis-60 flex-wrap gap-3 sm:pl-6">
            {outside.map(([id, Icon]) => (
              <React.Fragment key={id}>{small(id, Icon)}</React.Fragment>
            ))}
          </div>
        ) : null}
      </div>

      {gateway
        ? part({
            children: (
              <span className="type-data block text-[11px]">
                {host} → x-eristack-tenant: {company}
              </span>
            ),
            className: "w-full",
            id: "gateway",
            title: t("nodes.gateway.title"),
          })
        : null}

      <div data-node="api" className="relative rounded-[var(--radius-card)] border border-border bg-surface p-3">
        <p className="mb-3 flex flex-wrap items-center gap-x-2 text-[13px]">
          <LayerDot layer={`http-${picks.http}`} />
          <span className="font-medium text-foreground">{options(`http.${picks.http}.label`)}</span>
          <span className="text-muted">
            {t("runsOn", { host: options(`deploy.${picks.deploy}.label`) })}
          </span>
        </p>
        {part({
          children: (
            <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
              {(many ? ["company", "rate", "token", "role", "once"] : ["rate", "token", "role", "once"]).map((id, index) => (
                <span key={id} className="flex items-center gap-2 whitespace-nowrap">
                  {index > 0 ? <span aria-hidden>→</span> : null}
                  {t(`checks.${id}`)}
                </span>
              ))}
            </span>
          ),
          className: "w-full",
          id: "guards",
        })}
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {part({ children: <DocumentsDrawing />, id: "documents", title: t("nodes.documents.title") })}
          {has("accounting")
            ? part({ children: <LedgerDrawing />, id: "accounting", title: t("nodes.accounting.title") })
            : null}
          {has("inventory")
            ? part({
                children: <StockDrawing costing={picks.costing} />,
                id: "inventory",
                title: `${t("nodes.inventory.title")}: ${options(`costing.${picks.costing}`)}`,
              })
            : null}
          {has("payments")
            ? part({ children: <PaymentDrawing />, id: "payments", title: t("nodes.payments.title") })
            : null}
          {has("messaging")
            ? part({ children: <EmailDrawing />, id: "messaging", title: t("nodes.messaging.title") })
            : null}
          {has("files") ? part({ children: <FilesDrawing />, id: "files", title: t("nodes.files.title") }) : null}
          {part({
            children: (
              <span className="flex flex-wrap gap-1">
                {["password", ...picks.signIn].map((id) => (
                  <span key={id} className="rounded-[4px] border border-[var(--border-strong)] px-1.5 text-[11px] leading-[18px]">
                    {t(`ways.${id}`)}
                  </span>
                ))}
              </span>
            ),
            id: "signIn",
            title: t("nodes.signIn.title"),
          })}
          {part({
            children: (
              <span className="type-data block space-y-1 text-[11px] leading-4">
                <span className="block">documents.clerk → read, write</span>
                {picks.authorization === "rbac-abac" ? (
                  <span className="block">{t("drawings.rule")}</span>
                ) : null}
              </span>
            ),
            id: "roles",
            title: t("nodes.roles.title"),
          })}
        </div>
      </div>

      <div className="relative flex flex-wrap gap-3">
        {part({
          children: (
            <span className="flex flex-wrap gap-2">
              {many ? <Schema name="public" note="tenancy_tenants" /> : null}
              {(many ? COMPANIES : ["public"]).map((id) => (
                <Schema
                  key={id}
                  name={many ? `t_${id}` : id}
                  note={app ? t("tables", { count: app.tables.length }) : ""}
                  layers={app?.tables.map((table) => table.layer) ?? []}
                  on={many && id === company}
                />
              ))}
            </span>
          ),
          className: "min-w-0 flex-[3] basis-72",
          id: "database",
          title: `Postgres · ${orm(picks.orm)}${picks.sibling === "other" ? ` + ${orm(other)}` : ""}`,
        })}
        {has("files")
          ? part({
              children: (
                <span className="flex items-start gap-2 leading-4">
                  <HardDrive className="size-4 shrink-0" /> {t("drawings.storage")}
                </span>
              ),
              className: "flex-1 basis-40",
              id: "storage",
              title: t("nodes.storage.title"),
            })
          : null}
      </div>
    </div>
  );
}

/** Parts that come or go move the lines. */
function shapeOf(picks: Picks): string {
  return [picks.frontend, picks.buildOrder, picks.qa, picks.gateway, picks.tenancy, picks.costing, picks.sibling, picks.authorization, ...picks.modules, ...picks.signIn].join();
}

/** One Postgres schema: a square per table, in the colour of the part that brought it. */
function Schema({ name, note, layers = [], on }: { name: string; note: string; layers?: string[]; on?: boolean }) {
  return (
    <span
      className={cn(
        "block min-w-[7.5rem] flex-1 rounded-[6px] border p-2",
        on ? "border-[var(--brand-primary)]" : "border-border",
      )}
    >
      <span className="type-data flex justify-between gap-2 text-[11px] leading-4">
        <span className="text-foreground">{name}</span>
        <span>{note}</span>
      </span>
      {layers.length > 0 ? (
        <span aria-hidden className="mt-1.5 flex flex-wrap gap-1">
          {layers.map((layer, index) => (
            <span key={index} className="h-2 w-3 rounded-[2px]" style={{ background: layerColor(layer) }} />
          ))}
        </span>
      ) : null}
    </span>
  );
}
