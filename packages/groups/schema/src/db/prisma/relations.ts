import type { ReferentialAction } from "../../core/types.js";
import type { ForeignKeyIR, TableIR, TableSetIR } from "../ir.js";
import { defaultModelName } from "./naming.js";
import { DEFAULT_MODEL_PREFIX, type PrismaProvider } from "./types.js";

export interface PrismaModelSource {
  readonly set: TableSetIR;
  readonly modelPrefix?: string;
  readonly modelNames?: Readonly<Record<string, string>>;
}

interface Inbound {
  readonly sourceModel: string;
  readonly sourceKey: string;
  readonly source: TableIR;
  readonly fk: ForeignKeyIR;
}

/** Every table's model name and inbound foreign keys across all sets of one config. */
export interface PrismaRelationContext {
  modelName(area: string, tableKey: string): string;
  table(area: string, tableKey: string): TableIR;
  inbound(area: string, tableKey: string): readonly Inbound[];
}

const slot = (area: string, key: string): string => `${area}\0${key}`;

export function buildPrismaRelationContext(
  sources: readonly PrismaModelSource[],
): PrismaRelationContext {
  const models = new Map<string, string>();
  const tables = new Map<string, TableIR>();
  for (const { set, modelPrefix, modelNames } of sources) {
    for (const [key, table] of Object.entries(set.tables)) {
      const explicit = modelNames?.[key] ?? modelNames?.[table.name];
      models.set(
        slot(set.area, key),
        explicit ?? defaultModelName(modelPrefix ?? DEFAULT_MODEL_PREFIX, set.area, key),
      );
      tables.set(slot(set.area, key), table);
    }
  }
  const inbound = new Map<string, Inbound[]>();
  for (const { set } of sources) {
    for (const [key, table] of Object.entries(set.tables)) {
      for (const fk of table.foreignKeys ?? []) {
        const target = slot(fk.references.area ?? set.area, fk.references.table);
        const list = inbound.get(target) ?? [];
        list.push({ sourceModel: models.get(slot(set.area, key))!, sourceKey: key, source: table, fk });
        inbound.set(target, list);
      }
    }
  }
  return {
    modelName: (area, key) => {
      const name = models.get(slot(area, key));
      if (name === undefined) throw new Error(`Prisma: no model for ${area}.${key}`);
      return name;
    },
    table: (area, key) => tables.get(slot(area, key))!,
    inbound: (area, key) => inbound.get(slot(area, key)) ?? [],
  };
}

const ACTION: Record<ReferentialAction, string> = {
  "no action": "NoAction",
  cascade: "Cascade",
  "set null": "SetNull",
  restrict: "Restrict",
  "set default": "SetDefault",
};

const upperFirst = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
const lowerFirst = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1);

function claim(used: Set<string>, base: string, fallbacks: readonly string[]): string {
  for (const c of [base, ...fallbacks]) {
    if (!used.has(c)) {
      used.add(c);
      return c;
    }
  }
  let n = 2;
  while (used.has(`${base}${n}`)) n += 1;
  used.add(`${base}${n}`);
  return `${base}${n}`;
}

function isOneToOne(source: TableIR, fk: ForeignKeyIR): boolean {
  const key = [...fk.columns].sort().join("\0");
  const same = (cols: readonly string[]): boolean => [...cols].sort().join("\0") === key;
  if (same(source.primaryKey)) return true;
  if (fk.columns.length === 1 && source.columns.find((c) => c.propertyName === fk.columns[0])!.unique) {
    return true;
  }
  return source.indexes.some((i) => i.unique && i.entries === undefined && i.where === undefined && same(i.columns));
}

/** Relation lines (forward then back) for one model, with deterministic, collision-free field names. */
export function emitRelationFields(
  ctx: PrismaRelationContext,
  area: string,
  tableKey: string,
  table: TableIR,
  provider: PrismaProvider,
): string[] {
  const used = new Set(table.columns.map((c) => c.propertyName));
  const pair = (a: string, b: string): string => `${a}\0${b}`;
  const outbound = (table.foreignKeys ?? []).map((fk) => ({
    fk,
    targetModel: ctx.modelName(fk.references.area ?? area, fk.references.table),
  }));
  const self = ctx.modelName(area, tableKey);
  const inbound = ctx.inbound(area, tableKey);

  // A relation needs an explicit name when two relations connect the same pair of models (or a model to itself).
  const pairCount = new Map<string, number>();
  for (const o of outbound) {
    const k = pair(self, o.targetModel);
    pairCount.set(k, (pairCount.get(k) ?? 0) + 1);
  }
  const needsName = (source: string, target: string): boolean =>
    source === target || (pairCount.get(pair(source, target)) ?? 0) > 1;
  const inboundPairCount = new Map<string, number>();
  for (const i of inbound) {
    const k = pair(i.sourceModel, self);
    inboundPairCount.set(k, (inboundPairCount.get(k) ?? 0) + 1);
  }

  const lines: string[] = [];
  for (const { fk, targetModel } of outbound) {
    const base =
      fk.field ??
      (fk.columns.length === 1
        ? fk.columns[0]!.replace(/Id$/, "")
        : lowerFirst(fk.references.table));
    const cols = fk.columns.map(upperFirst).join("");
    const name = claim(used, base === fk.columns[0] ? `${base}Rel` : base, [`${base}By${cols}`]);
    const optional = fk.columns.some((c) => table.columns.find((x) => x.propertyName === c)!.nullable);
    const attrs: string[] = [];
    if (needsName(self, targetModel)) attrs.push(JSON.stringify(fk.name));
    attrs.push(`fields: [${fk.columns.join(", ")}]`);
    attrs.push(`references: [${fk.references.columns.join(", ")}]`);
    // Always explicit: Prisma's own defaults (Restrict / Cascade) differ from Drizzle's (no action),
    // and both ORMs must migrate to the same constraint.
    attrs.push(`onDelete: ${ACTION[fk.onDelete ?? "no action"]}`);
    attrs.push(`onUpdate: ${ACTION[fk.onUpdate ?? "no action"]}`);
    // SQLite has no named foreign keys; Prisma rejects `map:` there.
    if (provider === "postgresql") attrs.push(`map: ${JSON.stringify(fk.name)}`);
    lines.push(`  ${name} ${targetModel}${optional ? "?" : ""} @relation(${attrs.join(", ")})`);
  }
  for (const i of inbound) {
    const one = isOneToOne(i.source, i.fk);
    const base = i.fk.back ?? lowerFirst(i.sourceKey);
    const cols = i.fk.columns.map(upperFirst).join("");
    const name = claim(used, base, [`${base}By${cols}`, `${base}${upperFirst(i.sourceModel)}`]);
    const named =
      i.sourceModel === self ||
      (inboundPairCount.get(pair(i.sourceModel, self)) ?? 0) > 1 ||
      needsName(self, i.sourceModel);
    lines.push(
      `  ${name} ${i.sourceModel}${one ? "?" : "[]"}${named ? ` @relation(${JSON.stringify(i.fk.name)})` : ""}`,
    );
  }
  return lines;
}
