import type { TableIR } from "../ir.js";
import type { PrismaProvider } from "./types.js";
import { emitFieldLine } from "./emit-field.js";

export function emitModel(
  modelName: string,
  table: TableIR,
  provider: PrismaProvider,
): string {
  const lines: string[] = [];
  lines.push(`model ${modelName} {`);

  const pk = table.primaryKey;
  const prismaId = table.prismaIdentifier;
  const singlePk = pk.length === 1;
  const idSet = new Set(prismaId ?? pk);

  for (const col of table.columns) {
    lines.push(
      emitFieldLine(col, table.name, provider, {
        singlePk,
        inCompositeId: idSet.has(col.propertyName) && !singlePk,
      }),
    );
  }

  if (pk.length > 1) {
    lines.push(`  @@id([${pk.join(", ")}])`);
  } else if (prismaId !== null && prismaId.length > 0) {
    lines.push(`  @@id([${prismaId.join(", ")}])`);
  }

  for (const idx of table.indexes) {
    const cols = `[${idx.columns.join(", ")}]`;
    if (idx.unique) {
      lines.push(`  @@unique(${cols}, map: "${idx.name}")`);
    } else {
      lines.push(`  @@index(${cols}, map: "${idx.name}")`);
    }
  }

  lines.push(`  @@map("${table.name}")`);
  lines.push("}");
  return lines.join("\n");
}