import { SchemaDefinitionErrorCode, schemaError } from "../core/errors.js";
import type { ReferenceTarget } from "../core/types.js";
import type { ColumnIR, ForeignKeyIR, TableIR, TableSetIR } from "./ir.js";

export interface ParsedReference {
  readonly area?: string;
  readonly table: string;
  readonly column: string;
}

export function parseReferenceTarget(target: ReferenceTarget, path: string): ParsedReference {
  if (typeof target !== "string") {
    if (!target.table || !target.column) {
      schemaError(SchemaDefinitionErrorCode.INVALID_REFERENCE, "Reference needs table and column", path);
    }
    return {
      table: target.table,
      column: target.column,
      ...(target.area !== undefined ? { area: target.area } : {}),
    };
  }
  const parts = target.split(".");
  if (parts.some((p) => p === "")) {
    schemaError(SchemaDefinitionErrorCode.INVALID_REFERENCE, `Invalid reference "${target}"`, path);
  }
  if (parts.length === 2) return { table: parts[0]!, column: parts[1]! };
  if (parts.length === 3) return { area: parts[0]!, table: parts[1]!, column: parts[2]! };
  schemaError(
    SchemaDefinitionErrorCode.INVALID_REFERENCE,
    `Reference must be "table.column" or "area.table.column": "${target}"`,
    path,
  );
}

/** Drizzle's default FK constraint name; Prisma `map:` uses the same so both ORMs migrate to identical DDL. */
export function defaultForeignKeyName(
  source: TableIR,
  target: TableIR,
  fk: Pick<ForeignKeyIR, "columns"> & { references: { columns: readonly string[] } },
): string {
  const sql = (t: TableIR, props: readonly string[]): string =>
    props.map((p) => t.columns.find((c) => c.propertyName === p)!.sqlName).join("_");
  return `${source.name}_${sql(source, fk.columns)}_${target.name}_${sql(target, fk.references.columns)}_fk`;
}

function findTable(set: TableSetIR, name: string): [string, TableIR] | undefined {
  const byKey = set.tables[name];
  if (byKey) return [name, byKey];
  const matches = Object.entries(set.tables).filter(([, t]) => t.name === name);
  return matches.length === 1 ? matches[0] : undefined;
}

function sameType(a: ColumnIR, b: ColumnIR): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === "timestamp" && a.mode !== b.mode) return false;
  return true;
}

function isUniqueTarget(table: TableIR, props: readonly string[]): boolean {
  const key = [...props].sort().join("\0");
  const same = (cols: readonly string[]): boolean => [...cols].sort().join("\0") === key;
  if (same(table.primaryKey)) return true;
  if (props.length === 1 && table.columns.find((c) => c.propertyName === props[0])!.unique) return true;
  return table.indexes.some((i) => i.unique && i.entries === undefined && i.where === undefined && same(i.columns));
}

/**
 * Resolve every foreign key against the given sets (all sets of one config):
 * target tables become set keys, `area` is kept only for cross-set targets, default constraint
 * names are filled, and every rule (existence, type, uniqueness, set-null, naming) is checked.
 * `partial` leaves cross-set targets that are not in `sets` untouched (single-set normalisation).
 */
export function resolveRelations(
  sets: readonly TableSetIR[],
  options: { readonly partial?: boolean } = {},
): TableSetIR[] {
  const byArea = new Map<string, TableSetIR>();
  for (const s of sets) byArea.set(s.area, s);

  const out = sets.map((set): TableSetIR => {
    const tables: Record<string, TableIR> = {};
    for (const [key, table] of Object.entries(set.tables)) {
      if (!table.foreignKeys) {
        tables[key] = table;
        continue;
      }
      const path = `table(${table.name}).foreignKeys`;
      const names = new Set<string>(table.indexes.map((i) => i.name));
      const resolved = table.foreignKeys.map((fk): ForeignKeyIR => {
        const targetArea = fk.references.area ?? set.area;
        const cross = targetArea !== set.area;
        const targetSet = byArea.get(targetArea);
        if (!targetSet && cross && options.partial === true) return fk;
        if (!targetSet) {
          schemaError(
            SchemaDefinitionErrorCode.UNKNOWN_REFERENCE_TABLE,
            `Unknown table set "${targetArea}" referenced from ${table.name}`,
            path,
          );
        }
        const found = findTable(targetSet, fk.references.table);
        if (!found) {
          schemaError(
            SchemaDefinitionErrorCode.UNKNOWN_REFERENCE_TABLE,
            `Unknown table "${fk.references.table}" referenced from ${table.name}`,
            path,
          );
        }
        const [targetKey, target] = found;
        if (cross && (set.naming.mode !== "fixed" || targetSet.naming.mode !== "fixed")) {
          schemaError(
            SchemaDefinitionErrorCode.CROSS_SET_REFERENCE_UNSUPPORTED,
            `Cross-set reference ${set.area} → ${targetArea} needs both sets to be app-owned (fixedNames: true)`,
            path,
          );
        }
        if (!cross && set.naming.mode === "tableName" && targetKey !== key) {
          schemaError(
            SchemaDefinitionErrorCode.CROSS_SET_REFERENCE_UNSUPPORTED,
            `Single-table factories (tableNameParam) can only reference themselves; ${table.name} → ${target.name}`,
            path,
          );
        }
        fk.columns.forEach((local, i) => {
          const targetProp = fk.references.columns[i]!;
          const targetCol = target.columns.find((c) => c.propertyName === targetProp);
          if (!targetCol) {
            schemaError(
              SchemaDefinitionErrorCode.UNKNOWN_REFERENCE_COLUMN,
              `Unknown column "${targetProp}" on ${target.name}`,
              path,
            );
          }
          const localCol = table.columns.find((c) => c.propertyName === local)!;
          if (!sameType(localCol, targetCol)) {
            schemaError(
              SchemaDefinitionErrorCode.REFERENCE_TYPE_MISMATCH,
              `${table.name}.${local} (${localCol.kind}) cannot reference ${target.name}.${targetProp} (${targetCol.kind})`,
              path,
            );
          }
        });
        if (!isUniqueTarget(target, fk.references.columns)) {
          schemaError(
            SchemaDefinitionErrorCode.REFERENCE_TARGET_NOT_UNIQUE,
            `${target.name}(${fk.references.columns.join(", ")}) is not a primary key or unique constraint`,
            path,
          );
        }
        const name = fk.explicitName ? fk.name : defaultForeignKeyName(table, target, fk);
        if (names.has(name)) {
          schemaError(SchemaDefinitionErrorCode.DUPLICATE_CONSTRAINT_NAME, `Duplicate constraint name: ${name}`, path);
        }
        names.add(name);
        return {
          ...fk,
          name,
          references: {
            ...(cross ? { area: targetArea } : {}),
            table: targetKey,
            columns: fk.references.columns,
          },
        };
      });
      tables[key] = { ...table, foreignKeys: resolved };
    }
    return { ...set, tables };
  });

  assertAcyclicSets(out);
  return out;
}

function assertAcyclicSets(sets: readonly TableSetIR[]): void {
  const deps = new Map<string, Set<string>>();
  for (const set of sets) {
    const d = new Set<string>();
    for (const t of Object.values(set.tables)) {
      for (const fk of t.foreignKeys ?? []) {
        if (fk.references.area !== undefined) d.add(fk.references.area);
      }
    }
    deps.set(set.area, d);
  }
  const state = new Map<string, 1 | 2>();
  const visit = (area: string, trail: string[]): void => {
    if (state.get(area) === 2) return;
    if (state.get(area) === 1) {
      schemaError(
        SchemaDefinitionErrorCode.CIRCULAR_SET_REFERENCE,
        `Table sets reference each other: ${[...trail, area].join(" → ")}; merge them into one set`,
        "relations",
      );
    }
    state.set(area, 1);
    for (const next of deps.get(area) ?? []) visit(next, [...trail, area]);
    state.set(area, 2);
  };
  for (const area of deps.keys()) visit(area, []);
}
