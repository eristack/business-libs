"use client";

import { useTranslations } from "next-intl";
import * as React from "react";
import examples from "@/generated/cli-examples.json";
import { GUARD_FACTS } from "@/lib/cli/guards";
import type { Route } from "@/lib/cli/routes";
import { cn } from "@/lib/cn";
import { useApp, useCli } from "../cli-context";
import { LayerTag } from "../layer-tag";
import { curlOf } from "../data/curl";
import { groupByLayer, markOf } from "../data/group";

const METHOD_COLOR: Record<string, string> = {
  DELETE: "text-[var(--cli-removed)]",
  GET: "text-[var(--accent-text)]",
  PATCH: "text-[var(--brand-primary)]",
  POST: "text-[var(--cli-added)]",
  PUT: "text-foreground",
};

type Example = {
  request: { path: string; headers?: Record<string, string>; body?: unknown };
  response: { status: number; body?: unknown; headers?: Record<string, string> };
};

const EXAMPLES = examples as Record<string, Example>;

function excerpt(file: string | undefined, line: number, endLine: number): string {
  if (!file) return "";
  const lines = file.split("\n");
  return lines.slice(line - 1, Math.min(endLine, line + 13)).join("\n");
}

function openWhy(route: Route): "health" | "signIn" | "oauth" | "blob" | "capture" | "other" {
  if (/^\/(health|ready|health\/live|health\/ready)$/.test(route.path)) return "health";
  if (/^\/auth\/(register|login|refresh|logout)$/.test(route.path)) return "signIn";
  if (route.path.startsWith("/auth/magic-link") && route.path !== "/auth/magic-link/capture") return "signIn";
  if (route.path === "/auth/magic-link/capture") return "capture";
  if (route.path.startsWith("/oauth/")) return "oauth";
  if (route.path === "/files/blob") return "blob";
  return "other";
}

export function Api() {
  const app = useApp();
  const { change, picks, target, open } = useCli();
  const t = useTranslations("cliData");
  const [query, setQuery] = React.useState("");
  const selectedId = target.route ?? "POST /documents";
  const selected = app.routes.find((route) => route.id === selectedId) ?? app.routes[0] ?? null;
  const needle = query.trim().toLowerCase();
  const visible = app.routes.filter(
    (route) =>
      !needle ||
      route.path.toLowerCase().includes(needle) ||
      route.method.toLowerCase().includes(needle),
  );
  const removed = (change?.routes.removed ?? []).filter(
    (id) => !needle || id.toLowerCase().includes(needle),
  );
  const groups = groupByLayer(visible);

  React.useEffect(() => {
    if (!selected) return;
    document.getElementById(`cli-route-${selected.id}`)?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  const example = selected ? EXAMPLES[selected.id] : undefined;
  const many = picks.tenancy === "schema-per-tenant";

  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      <aside className="flex max-h-[40vh] min-h-0 shrink-0 flex-col border-b border-border lg:max-h-none lg:w-[320px] lg:border-b-0 lg:border-r">
        <div className="shrink-0 border-b border-border p-3">
          <label className="block text-xs text-muted">
            {t("api.search")}
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="mt-1.5 h-9 w-full rounded-[var(--radius-control)] border border-border bg-surface-raised px-3 text-[13px] text-foreground"
            />
          </label>
        </div>
        <nav aria-label={t("api.list")} className="min-h-0 flex-1 overflow-y-auto p-2">
          {groups.map((group) => (
            <div key={group.layer} className="mb-3">
              <p className="flex items-center justify-between px-2 py-1 text-xs text-muted">
                <LayerTag layer={group.layer} />
                <span className="type-data">{group.items.length}</span>
              </p>
              <ul>
                {group.items.map((route) => {
                  const mark = markOf(route.id, change?.routes ?? null);
                  const on = route.id === selected?.id;
                  return (
                    <li key={route.id}>
                      <button
                        type="button"
                        id={`cli-route-${route.id}`}
                        onClick={() => open({ route: route.id, view: "api" })}
                        className={cn(
                          "flex min-h-8 w-full items-center gap-2 rounded-lg px-2 py-1 text-left text-[13px]",
                          on ? "bg-surface-raised text-foreground" : "text-muted hover:text-foreground",
                        )}
                      >
                        <span className={cn("type-data w-14 shrink-0", METHOD_COLOR[route.method] ?? "text-muted")}>
                          {route.method}
                        </span>
                        <span className="type-data min-w-0 flex-1 truncate">{route.path}</span>
                        {mark ? (
                          <span
                            className={cn(
                              "type-data text-[11px]",
                              mark === "+" ? "text-[var(--cli-added)]" : "text-muted",
                            )}
                          >
                            {mark}
                          </span>
                        ) : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          {removed.length > 0 ? (
            <ul className="px-2">
              {removed.map((id) => (
                <li key={id} className="type-data py-1 text-[13px] text-muted line-through">
                  {id}
                </li>
              ))}
            </ul>
          ) : null}
        </nav>
      </aside>
      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto p-4">
        {selected ? (
          <article className="space-y-5">
            <header>
              <h2 className="type-data text-base text-foreground">
                <span className={METHOD_COLOR[selected.method]}>{selected.method}</span> {selected.path}
              </h2>
              {selected.router ? (
                <p className="mt-2 text-sm text-muted">{t("api.packageRoute", { package: selected.router })}</p>
              ) : null}
            </header>
            <section>
              <h3 className="mb-2 text-sm text-foreground">{t("api.journey")}</h3>
              {selected.guards.length === 0 ? (
                <p className="text-sm text-muted">{t(`api.open.${openWhy(selected)}`)}</p>
              ) : (
                <ol className="grid gap-2 lg:grid-cols-[repeat(auto-fit,minmax(13rem,1fr))]">
                  {selected.guards.map((guard, index) => {
                    const fact = GUARD_FACTS[guard.kind];
                    return (
                      <li
                        key={guard.kind}
                        className="min-w-0 rounded-[var(--radius-card)] border border-border bg-surface-raised p-3 [overflow-wrap:anywhere]"
                      >
                        <p className="text-[13px] text-foreground">
                          {index + 1}. {t(`api.guards.${guard.kind}.name`)}
                          {guard.detail ? (
                            <span className="type-data block text-xs text-muted">{guard.detail}</span>
                          ) : null}
                        </p>
                        <p className="mt-1 text-[12px] text-muted">{t(`api.guards.${guard.kind}.check`)}</p>
                        <p className="mt-1 type-data text-[12px] text-foreground">
                          {fact.flat
                            ? t("api.denyFlat", { code: fact.code, status: fact.status })
                            : t("api.deny", { code: fact.code, status: fact.status })}
                        </p>
                        {guard.kind === "idempotency" ? (
                          <p className="mt-1 text-[12px] text-muted">{t("api.idempotencyMore")}</p>
                        ) : null}
                        {guard.kind === "sign-in" ? (
                          <p className="mt-1 text-[12px] text-muted">{t("api.signInInvalid")}</p>
                        ) : null}
                        {guard.kind === "tenant" ? (
                          <p className="mt-1 text-[12px] text-muted">{t("api.tenantMore")}</p>
                        ) : null}
                      </li>
                    );
                  })}
                  <li className="flex items-center rounded-[var(--radius-card)] border border-border px-3 py-2 text-[13px] text-foreground">
                    {selected.guards.length + 1}. {t("api.handler")}
                  </li>
                </ol>
              )}
            </section>
            <section>
              <button
                type="button"
                onClick={() => open({ file: selected.file, line: selected.line, view: "files" })}
                className="text-[13px] text-[var(--accent-text)]"
              >
                {t("api.openCode")}
              </button>
              <pre className="type-data mt-2 overflow-x-auto rounded-[var(--radius-code)] border border-border bg-surface p-3 text-[13px] text-foreground">
                {excerpt(app.files[selected.file], selected.line, selected.endLine)}
              </pre>
            </section>
            <section>
              <h3 className="mb-2 text-sm text-foreground">{t("api.exchange")}</h3>
              {example ? (
                <>
                  {many ? <p className="mb-2 text-sm text-muted">{t("api.hostNote")}</p> : null}
                  <pre className="type-data overflow-x-auto rounded-[var(--radius-code)] border border-border bg-surface p-3 text-[13px] text-foreground">
                    {curlOf(selected.method, example.request, {
                      hostHeader: many ? "acme.example.com" : undefined,
                    })}
                  </pre>
                  <p className="mt-2 type-data text-[13px] text-muted">{example.response.status}</p>
                  <pre className="type-data mt-1 overflow-x-auto rounded-[var(--radius-code)] border border-border bg-surface p-3 text-[13px] text-foreground">
                    {example.response.body === undefined
                      ? ""
                      : typeof example.response.body === "string"
                        ? example.response.body
                        : JSON.stringify(example.response.body, null, 2)}
                  </pre>
                </>
              ) : (
                <p className="text-sm text-muted">{t("api.noExample")}</p>
              )}
            </section>
          </article>
        ) : null}
      </div>
    </div>
  );
}
