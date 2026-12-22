import { indexEntries, type TableIR } from "../ir.js";
import type { PrismaProvider } from "./types.js";
import { emitFieldLine } from "./emit-field.js";
import { emitRelationFields, type PrismaRelationContext } from "./relations.js";

export function emitModel(
  modelName: string,
  table: TableIR,
  provider: PrismaProvider,
  relation?: { readonly ctx: PrismaRelationContext; readonly area: string; readonly tableKey: string },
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

  if (relation) {
    lines.push(...emitRelationFields(relation.ctx, relation.area, relation.tableKey, table, provider));
  }

  if (pk.length > 1) {
    lines.push(`  @@id([${pk.join(", ")}])`);
  } else if (prismaId !== null && prismaId.length > 0) {
    lines.push(`  @@id([${prismaId.join(", ")}])`);
  }

  for (const idx of table.indexes) {
    if (idx.where !== undefined || idx.entries?.some((e) => "expression" in e)) {
      lines.push(
        `  // eristack: index "${idx.name}" uses an expression or WHERE clause; Prisma cannot express it (Drizzle migrations keep it)`,
      );
      continue;
    }
    const cols = `[${indexEntries(idx)
      .map((e) => (e.order === "desc" ? `${e.column}(sort: Desc)` : e.column))
      .join(", ")}]`;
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