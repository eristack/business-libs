import { indexEntries, type TableIR } from "./ir.js";

export function describeTable(ir: TableIR): string {
  const lines: string[] = [];
  lines.push(`Table ${ir.name}${ir.description ? ` — ${ir.description}` : ""}`);
  if (ir.primaryKey.length > 0) {
    lines.push(`  Primary key: (${ir.primaryKey.join(", ")})`);
  } else if (ir.prismaIdentifier !== null) {
    lines.push(`  Primary key: (none)`);
    lines.push(`  Prisma identifier: (${ir.prismaIdentifier.join(", ")})`);
  }
  for (const col of ir.columns) {
    const flags: string[] = [];
    if (col.primaryKey) flags.push("pk");
    if (col.unique) flags.push("unique");
    if (col.nullable) flags.push("nullable");
    const kind =
      col.kind === "timestamp"
        ? `timestamp(${col.mode ?? "?"})`
        : col.kind === "text" && col.maxLength !== undefined
          ? col.varchar === true
            ? `text(varchar ${col.maxLength})`
            : `text(${col.maxLength})`
          : col.kind === "decimal"
            ? col.precision !== undefined
              ? `decimal(${col.precision},${col.scale})`
              : "decimal"
            : col.kind;
    const def =
      col.default !== undefined ? ` default=${JSON.stringify(col.default)}` : "";
    const origin =
      col.origin !== undefined ? ` from ${col.origin.kind}(${col.origin.logicalName})` : "";
    const flagStr = flags.length > 0 ? ` [${flags.join(", ")}]` : "";
    lines.push(`  ${col.propertyName}: ${kind} → ${col.sqlName}${flagStr}${def}${origin}`);
  }
  for (const idx of ir.indexes) {
    const u = idx.unique ? "unique " : "";
    const cols = indexEntries(idx)
      .map((e) =>
        e.expression !== undefined ? e.expression : e.order === "desc" ? `${e.column} desc` : e.column,
      )
      .join(", ");
    const where = idx.where !== undefined ? ` where ${idx.where}` : "";
    lines.push(`  ${u}index ${idx.name} (${cols})${where}`);
  }
  for (const fk of ir.foreignKeys ?? []) {
    const ref = fk.references;
    const target = `${ref.area !== undefined ? `${ref.area}.` : ""}${ref.table}(${ref.columns.join(", ")})`;
    const actions = [
      fk.onDelete !== undefined ? `on delete ${fk.onDelete}` : "",
      fk.onUpdate !== undefined ? `on update ${fk.onUpdate}` : "",
    ].filter(Boolean);
    lines.push(
      `  foreign key ${fk.name || "(unnamed)"} (${fk.columns.join(", ")}) → ${target}${actions.length ? ` ${actions.join(" ")}` : ""}`,
    );
  }
  return lines.join("\n");
}