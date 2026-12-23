"use client";

import { KeyRound } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import type { Table } from "@/lib/cli/tables";
import { relationsOf } from "@/lib/cli/relations";
import {
  EXAMPLE_COMPANIES,
  TENANCY_REGISTRY_COLUMNS,
  TENANT_SCHEMA_PREFIX,
} from "@/lib/cli/guards";
import { cn } from "@/lib/cn";
import { useApp, useCli } from "../cli-context";
import { LayerDot, LayerTag } from "../layer-tag";
import { groupByLayer, markOf } from "../data/group";
import { prismaFileFor } from "../data/prisma-file";

function matches(table: Table, query: string): boolean {
  if (!query) return true;
  const needle = query.toLowerCase();
  return (
    table.name.toLowerCase().includes(needle) ||
    table.columns.some((column) => column.name.toLowerCase().includes(needle))
  );
}

export function Database() {
  const app = useApp();
  const { before, change, picks, target, open } = useCli();
  const t = useTranslations("cliData");
  const layers = useTranslations("cli.layers");
  const [query, setQuery] = React.useState("");
  const [company, setCompany] = React.useState<(typeof EXAMPLE_COMPANIES)[number]>("acme");
  const selected = target.table ?? null;
  const present = new Set(app.tables.map((table) => table.name));
  const links = selected ? relationsOf(selected, present) : null;

  const removed = (before?.tables ?? []).filter(
    (table) => change?.tables.removed.includes(table.name) && matches(table, query),
  );
  const visible = app.tables.filter((table) => matches(table, query));
  const groups = groupByLayer(visible).map((group) => ({
    ...group,
    gone: removed.filter((table) => table.layer === group.layer),
  }));
  for (const table of removed) {
    if (!groups.some((group) => group.layer === table.layer)) {
      groups.push({ gone: [table], items: [], layer: table.layer });
    }
  }

  React.useEffect(() => {
    if (!selected) return;
    document.getElementById(`cli-table-${selected}`)?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  const pick = (name: string) => open({ table: name, view: "database" });

  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      <aside className="flex max-h-[40vh] min-h-0 shrink-0 flex-col border-b border-border lg:max-h-none lg:w-[260px] lg:border-b-0 lg:border-r">
        <div className="shrink-0 border-b border-border p-3">
          <label className="block text-xs text-muted">
            {t("database.search")}
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="mt-1.5 h-9 w-full rounded-[var(--radius-control)] border border-border bg-surface-raised px-3 text-[13px] text-foreground"
            />
          </label>
        </div>
        <nav aria-label={t("database.list")} className="min-h-0 flex-1 overflow-y-auto p-2">
          {groups.map((group) => (
            <div key={group.layer} className="mb-3">
              <p className="flex items-center justify-between px-2 py-1 text-xs text-muted">
                <LayerTag layer={group.layer} />
                <span className="type-data">{group.items.length + group.gone.length}</span>
              </p>
              <ul>
                {group.items.map((table) => {
                  const mark = markOf(table.name, change?.tables ?? null);
                  const on = table.name === selected;
                  return (
                    <li key={table.name}>
                      <button
                        type="button"
                        onClick={() => pick(table.name)}
                        className={cn(
                          "flex h-8 w-full items-center gap-2 rounded-lg px-2 text-left text-[13px]",
                          on ? "bg-surface-raised text-foreground" : "text-muted hover:text-foreground",
                        )}
                      >
                        <span className="type-data min-w-0 flex-1 truncate">{table.name}</span>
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
                {group.gone.map((table) => (
                  <li key={table.name}>
                    <p className="flex h-8 items-center gap-2 px-2 text-[13px] text-muted">
                      <span className="type-data min-w-0 flex-1 truncate line-through">{table.name}</span>
                      <span className="type-data text-[11px] text-[var(--cli-removed)]">−</span>
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
      <div className="min-h-0 min-w-0 flex-1 overflow-y-auto p-4">
        <p className="mb-4 text-sm text-muted">{t("database.linksNote")}</p>
        {picks.tenancy === "schema-per-tenant" ? (
          <section className="mb-4 rounded-[var(--radius-card)] border border-border bg-surface-raised p-4">
            <p className="text-sm text-foreground">{t("database.tenancyLead")}</p>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <div className="rounded-[var(--radius-control)] border border-border p-3">
                <p className="type-data text-[13px] text-foreground">public</p>
                <p className="mt-1 type-data text-[13px] text-muted">tenancy_tenants</p>
                <p className="mt-1 text-xs text-muted">{TENANCY_REGISTRY_COLUMNS.join(", ")}</p>
              </div>
              <div className="rounded-[var(--radius-control)] border border-border p-3">
                <div className="flex flex-wrap gap-1" role="tablist" aria-label={t("database.companies")}>
                  {EXAMPLE_COMPANIES.map((id) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={company === id}
                      onClick={() => setCompany(id)}
                      className={cn(
                        "h-8 rounded-lg px-2 text-[13px]",
                        company === id
                          ? "bg-surface text-foreground shadow-[inset_0_0_0_1px_var(--border-strong)]"
                          : "text-muted hover:text-foreground",
                      )}
                    >
                      {id}
                    </button>
                  ))}
                </div>
                <p className="mt-2 type-data text-[13px] text-foreground">
                  {TENANT_SCHEMA_PREFIX}
                  {company}
                </p>
                <p className="mt-1 text-xs text-muted">{t("database.sameTables")}</p>
                <p className="mt-2 type-data text-xs text-muted">
                  {app.tables.map((table) => table.name).join(", ")}
                </p>
              </div>
            </div>
            <p className="mt-3 text-sm text-muted">{t("database.noCross")}</p>
          </section>
        ) : null}
        {groups.map((group) => (
          <section key={group.layer} className="mb-6">
            <h2 className="mb-3 text-sm text-muted">
              <LayerTag layer={group.layer} />
            </h2>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3">
              {group.items.map((table) => {
                const on = table.name === selected;
                const related = Boolean(links?.related.has(table.name));
                const prisma = picks.orm === "prisma" ? prismaFileFor(table.name, app.files) : null;
                const tableLinks = on ? relationsOf(table.name, present) : null;
                return (
                  <article
                    key={table.name}
                    id={`cli-table-${table.name}`}
                    className={cn(
                      "rounded-[var(--radius-card)] border bg-surface-raised p-3",
                      on
                        ? "border-[var(--brand-primary)]"
                        : related
                          ? "border-[var(--border-strong)]"
                          : "border-border",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => pick(table.name)}
                      className="type-data text-left text-[13px] text-foreground"
                    >
                      {table.name}
                    </button>
                    <ul className="mt-2 space-y-1">
                      {table.columns.map((column) => (
                        <li key={column.name} className="flex flex-wrap items-baseline gap-x-2 text-[12px]">
                          {column.primaryKey ? (
                            <KeyRound aria-label={t("database.primaryKey")} className="size-3.5 text-muted" />
                          ) : (
                            <span className="inline-block w-3.5" />
                          )}
                          <span className="type-data text-foreground">{column.name}</span>
                          <span className="type-data text-muted">{column.type}</span>
                          {column.unique && !column.primaryKey ? (
                            <span className="text-muted">{t("database.unique")}</span>
                          ) : null}
                          {!column.notNull && !column.primaryKey ? (
                            <span className="text-muted">{t("database.optional")}</span>
                          ) : null}
                          {column.default ? (
                            <span className="type-data text-muted">{column.default}</span>
                          ) : null}
                          {column.layer ? (
                            <span title={t("database.addedBy", { layer: layers(column.layer) })}>
                              <LayerDot layer={column.layer} />
                            </span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                    {table.indexes.length > 0 ? (
                      <ul className="mt-2 space-y-0.5 text-[12px] text-muted">
                        {table.indexes.map((index) => (
                          <li key={index.name}>
                            {index.unique
                              ? t("database.uniqueTogether", { columns: index.columns.join(", ") })
                              : t("database.indexOn", { columns: index.columns.join(", ") })}
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    {tableLinks && (tableLinks.pointsTo.length > 0 || tableLinks.usedBy.length > 0) ? (
                      <div className="mt-3 space-y-2 text-[12px]">
                        {tableLinks.pointsTo.length > 0 ? (
                          <p>
                            <span className="text-muted">{t("database.pointsTo")} </span>
                            {tableLinks.pointsTo.map(([from, column, to, toColumn]) => (
                              <button
                                key={`${from}.${column}`}
                                type="button"
                                onClick={() => pick(to)}
                                className="type-data mr-2 text-[var(--accent-text)]"
                              >
                                {column} → {to}.{toColumn}
                              </button>
                            ))}
                          </p>
                        ) : null}
                        {tableLinks.usedBy.length > 0 ? (
                          <p>
                            <span className="text-muted">{t("database.usedBy")} </span>
                            {tableLinks.usedBy.map(([from, column, , toColumn]) => (
                              <button
                                key={`${from}.${column}`}
                                type="button"
                                onClick={() => pick(from)}
                                className="type-data mr-2 text-[var(--accent-text)]"
                              >
                                {from}.{column} → {toColumn}
                              </button>
                            ))}
                          </p>
                        ) : null}
                      </div>
                    ) : null}
                    <div className="mt-3">
                      {picks.orm === "prisma" ? (
                        <div className="space-y-1">
                          <p className="text-[12px] text-muted">{t("database.prismaSame")}</p>
                          {prisma ? (
                            <button
                              type="button"
                              onClick={() => open({ file: prisma.file, line: prisma.line, view: "files" })}
                              className="text-[13px] text-[var(--accent-text)]"
                            >
                              {t("database.openPrisma")}
                            </button>
                          ) : (
                            <p className="text-[12px] text-muted">{t("database.prismaMissing")}</p>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => open({ file: table.file, line: table.line, view: "files" })}
                          className="text-[13px] text-[var(--accent-text)]"
                        >
                          {t("database.openSql")}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
