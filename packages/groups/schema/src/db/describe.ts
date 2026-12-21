import type { TableIR } from "./ir.js";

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
    const flagStr = flags.length > 0 ? ` [${flags.join(", ")}]` : "";
    lines.push(`  ${col.propertyName}: ${kind} → ${col.sqlName}${flagStr}${def}`);
  }
  for (const idx of ir.indexes) {
    const u = idx.unique ? "unique " : "";
    lines.push(`  ${u}index ${idx.name} (${idx.columns.join(", ")})`);
  }
  return lines.join("\n");
}